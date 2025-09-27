# Image Generation Agent

An Express.js API agent that generates images using Google Gemini AI. This agent can be integrated with the main AI assistant to provide image generation capabilities.

## Features

- **Text-to-Image Generation**: Generate images from text prompts
- **Style Options**: Multiple artistic styles (realistic, artistic, cartoon, abstract, vintage, futuristic)
- **Image Enhancement**: Upscale, sharpen, and color enhance existing images
- **Multiple Dimensions**: Support for various image sizes
- **RESTful API**: Easy integration with other services

## Installation

1. Install dependencies:

```bash
npm install
```

2. Set up environment variables:
   Create a `.env` file with:

```
OPENAI_API_KEY=your_gemini_api_key_here
PORT=3001
NODE_ENV=development
```

3. Start the server:

```bash
npm start
# or for development
npm run dev
```

## API Endpoints

### Health Check

- **GET** `/api/health` - Check agent status

### Agent Information

- **GET** `/api/info` - Get agent metadata and capabilities

### Image Generation

- **POST** `/api/generate` - Generate images from text prompts

**Request Body:**

```json
{
  "prompt": "A beautiful sunset over mountains",
  "style": "realistic",
  "dimensions": "1024x1024",
  "quality": "high"
}
```

**Response:**

```json
{
  "success": true,
  "image": "base64_encoded_image_data",
  "metadata": {
    "prompt": "A beautiful sunset over mountains",
    "enhanced_prompt": "Create a photorealistic image...",
    "style": "realistic",
    "dimensions": "1024x1024",
    "quality": "high",
    "generation_time": 1500,
    "agent": "Image Generation Agent"
  }
}
```

## Integration with Main Agent

This agent can be added to the main AI assistant by:

1. Adding the agent metadata to the `agents/` folder
2. Updating the main agent to discover and route image generation requests
3. Implementing the agent discovery system

## Agent Metadata

```json
{
  "id": "image_generator",
  "name": "Image Generation Agent",
  "description": "Generates images using Google Gemini AI",
  "version": "1.0.0",
  "capabilities": [
    "text-to-image generation",
    "image enhancement",
    "style transfer",
    "creative image generation"
  ],
  "endpoints": {
    "generate": "/api/generate",
    "health": "/api/health",
    "info": "/api/info"
  }
}
```

## Usage Examples

### Generate a Realistic Image

```bash
curl -X POST http://localhost:3001/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "A futuristic city with flying cars",
    "style": "realistic",
    "dimensions": "1024x1024"
  }'
```

### Generate an Artistic Image

```bash
curl -X POST http://localhost:3001/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "A magical forest with glowing mushrooms",
    "style": "artistic",
    "dimensions": "512x512"
  }'
```

## Development

- **Port**: 3001 (configurable via PORT environment variable)
- **CORS**: Enabled for cross-origin requests
- **File Upload**: Supports up to 10MB files
- **Image Processing**: Uses Sharp for image manipulation

## License

ISC
