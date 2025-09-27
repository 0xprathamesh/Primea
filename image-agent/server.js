const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const OpenAI = require("openai");
const multer = require("multer");
const sharp = require("sharp");
const path = require("path");
const fs = require("fs");
const { paymentMiddleware } = require("x402-express");
const config = require("./config");

// Load environment variables
dotenv.config();

const app = express();
const PORT = config.PORT;

// Middleware
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Payment middleware for image generation
console.log("🔧 Configuring x402 payment middleware...");
console.log("Payment Address:", config.PAYMENT_ADDRESS);
console.log("Payment Amount:", config.PAYMENT_AMOUNT);
console.log("Network:", config.PAYMENT_NETWORK);
console.log("USDC Address:", config.USDC_ADDRESS);
console.log("Facilitator URL:", config.FACILITATOR_URL);

app.use(
  paymentMiddleware(
    config.PAYMENT_ADDRESS,
    {
      "/api/generate": {
        price: {
          amount: "10000", 
          asset: {
            address: config.USDC_ADDRESS,
            decimals: 6,
            eip712: {
              name: "USDC",
              version: "2",
            },
          },
        },
        network: config.PAYMENT_NETWORK,
      },
    },
    {
      url: config.FACILITATOR_URL,
    }
  )
);

console.log("✅ x402 payment middleware configured for /api/generate");


const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

// Initialize Gemini AI
// const genAI = new GoogleGenerativeAI(
//   process.env.GEMINI_API_KEY || "AIzaSyAr8jLgHyDJkzzBs7YbmMJO1cSIyNjW0t0"
// );


const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});


const agentMetadata = {
  id: "image_generator",
  name: "Image Generation Agent",
  description: "Generates images using Google Gemini AI based on text prompts",
  version: "1.0.0",
  capabilities: [
    "text-to-image generation",
    "image enhancement",
    "style transfer",
    "creative image generation",
  ],
  endpoints: {
    generate: "/api/generate",
    health: "/api/health",
    info: "/api/info",
  },
  responseFormat: {
    success: {
      image: "base64_encoded_image",
      metadata: {
        prompt: "string",
        style: "string",
        dimensions: "string",
        generation_time: "number",
      },
    },
    error: {
      error: "string",
      message: "string",
      code: "number",
    },
  },
};


app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    agent: agentMetadata.name,
    version: agentMetadata.version,
    timestamp: new Date().toISOString(),
  });
});


app.get("/api/info", (req, res) => {
  res.json(agentMetadata);
});


app.post("/api/generate", async (req, res) => {
  try {
    const {
      prompt,
      style = "realistic",
      dimensions = "1024x1024",
      quality = "high",
    } = req.body;

    if (!prompt) {
      return res.status(400).json({
        error: "Missing prompt",
        message: "A text prompt is required to generate an image",
        code: 400,
      });
    }

    const startTime = Date.now();


    const enhancedPrompt = enhancePrompt(prompt, style);


    try {
      const dalleResponse = await openai.images.generate({
        model: "dall-e-3",
        prompt: enhancedPrompt,
        size: getDalleSize(dimensions),
        quality: quality === "hd" ? "hd" : "standard",
        n: 1,
        response_format: "url",
      });

      const imageUrl = dalleResponse.data[0].url;
      const generationTime = Date.now() - startTime;

      res.json({
        success: true,
        message: `🎨 Image generated successfully!`,
        details: {
          prompt: prompt,
          enhanced_prompt: enhancedPrompt,
          style: style,
          dimensions: dimensions,
          quality: quality,
          agent: agentMetadata.name,
          model: "dall-e-3",
          status: "Image generation completed",
          imageUrl: imageUrl,
        },
        metadata: {
          prompt: prompt,
          enhanced_prompt: enhancedPrompt,
          style: style,
          dimensions: dimensions,
          quality: quality,
          generation_time: generationTime,
          agent: agentMetadata.name,
          model: "dall-e-3",
          format: "png",
          imageUrl: imageUrl,
        },
      });
    } catch (imageError) {
      console.error("Image generation error:", imageError);

      const generationTime = Date.now() - startTime;

      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          error: "Image generation failed",
          message: `Failed to generate image: ${imageError.message}`,
          metadata: {
            prompt: prompt,
            enhanced_prompt: enhancedPrompt,
            style: style,
            dimensions: dimensions,
            quality: quality,
            generation_time: generationTime,
            agent: agentMetadata.name,
          },
        });
      }
    }
  } catch (error) {
    console.error("Image generation error:", error);
    if (!res.headersSent) {
      res.status(500).json({
        error: "Image generation failed",
        message: error.message,
        code: 500,
      });
    }
  }
});


app.post("/api/enhance", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "No image provided",
        message: "Please upload an image file to enhance",
        code: 400,
      });
    }

    const { enhancement_type = "upscale" } = req.body;
    const startTime = Date.now();

    
    let processedImage;
    const imageBuffer = req.file.buffer;

    switch (enhancement_type) {
      case "upscale":
        processedImage = await sharp(imageBuffer)
          .resize(2048, 2048, { fit: "inside", withoutEnlargement: false })
          .jpeg({ quality: 95 })
          .toBuffer();
        break;
      case "sharpen":
        processedImage = await sharp(imageBuffer)
          .sharpen()
          .jpeg({ quality: 90 })
          .toBuffer();
        break;
      case "color_enhance":
        processedImage = await sharp(imageBuffer)
          .modulate({ brightness: 1.1, saturation: 1.2 })
          .jpeg({ quality: 90 })
          .toBuffer();
        break;
      default:
        processedImage = imageBuffer;
    }

    const base64Image = processedImage.toString("base64");
    const processingTime = Date.now() - startTime;

    res.json({
      success: true,
      image: base64Image,
      metadata: {
        enhancement_type: enhancement_type,
        original_size: imageBuffer.length,
        processed_size: processedImage.length,
        processing_time: processingTime,
        agent: agentMetadata.name,
      },
    });
  } catch (error) {
    console.error("Image enhancement error:", error);
    if (!res.headersSent) {
      res.status(500).json({
        error: "Image enhancement failed",
        message: error.message,
        code: 500,
      });
    }
  }
});


function enhancePrompt(prompt, style) {
  const styleInstructions = {
    realistic:
      "Create a photorealistic image with high detail and natural lighting",
    artistic:
      "Create an artistic interpretation with creative composition and unique style",
    cartoon:
      "Create a cartoon-style illustration with vibrant colors and simplified shapes",
    abstract:
      "Create an abstract representation with bold colors and geometric forms",
    vintage:
      "Create a vintage-style image with retro aesthetics and muted tones",
    futuristic:
      "Create a futuristic image with sci-fi elements and modern technology",
  };

  const baseInstruction =
    styleInstructions[style] || styleInstructions.realistic;
  return `${baseInstruction}. ${prompt}`;
}


function getAspectRatio(dimensions) {
  const [width, height] = dimensions.split("x").map(Number);
  const ratio = width / height;

  if (Math.abs(ratio - 1) < 0.1) return "1:1";
  if (Math.abs(ratio - 4 / 3) < 0.1) return "4:3";
  if (Math.abs(ratio - 3 / 4) < 0.1) return "3:4";
  if (Math.abs(ratio - 16 / 9) < 0.1) return "16:9";
  if (Math.abs(ratio - 9 / 16) < 0.1) return "9:16";
  if (ratio > 1) return "16:9"; // landscape
  return "9:16"; // portrait
}


function getImageSize(dimensions) {
  const [width, height] = dimensions.split("x").map(Number);
  const maxDimension = Math.max(width, height);

  if (maxDimension <= 512) return "512";
  if (maxDimension <= 1024) return "1K";
  if (maxDimension <= 1536) return "1536";
  return "2K";
}


function getDalleSize(dimensions) {
  const [width, height] = dimensions.split("x").map(Number);


  if (width === 1024 && height === 1024) return "1024x1024";
  if (width === 1024 && height === 1792) return "1024x1792";
  if (width === 1792 && height === 1024) return "1792x1024";


  return "1024x1024";
}


function generatePlaceholderImage(dimensions, prompt) {
  const [width, height] = dimensions.split("x").map(Number);


  const canvas = {
    width: width || 1024,
    height: height || 1024,
  };


  const gradient = `data:image/svg+xml;base64,${Buffer.from(
    `
    <svg width="${canvas.width}" height="${
      canvas.height
    }" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#grad)"/>
      <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="24" fill="white" text-anchor="middle" dominant-baseline="middle">
        Generated Image
      </text>
      <text x="50%" y="60%" font-family="Arial, sans-serif" font-size="16" fill="white" text-anchor="middle" dominant-baseline="middle">
        ${prompt.substring(0, 50)}...
      </text>
    </svg>
  `
  ).toString("base64")}`;

  return gradient;
}


app.use((error, req, res, next) => {
  console.error("🚨 Server error:", error);
  console.error("🚨 Error stack:", error.stack);
  console.error("🚨 Request URL:", req.url);
  console.error("🚨 Request method:", req.method);
  console.error("🚨 Headers sent:", res.headersSent);

  if (!res.headersSent) {
    res.status(500).json({
      error: "Internal server error",
      message: "An unexpected error occurred",
      code: 500,
    });
  } else {
    console.error("🚨 Headers already sent, cannot send error response");
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🖼️  Image Generation Agent running on port ${PORT}`);
  console.log(`📋 Agent Info: http://localhost:${PORT}/api/info`);
  console.log(`❤️  Health Check: http://localhost:${PORT}/api/health`);
  console.log(`🎨 Generate Image: POST http://localhost:${PORT}/api/generate`);
});

module.exports = app;
