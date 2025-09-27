# Image Generation Agent

## Overview

This agent specializes in generating and enhancing images using Google Gemini AI technology.

## API Information

- **Base URL**: `http://localhost:3001`
- **Health Check**: `GET /api/health`
- **Agent Info**: `GET /api/info`

## Capabilities

- Text-to-image generation with multiple styles
- Image enhancement and upscaling
- Style transfer and artistic interpretation
- Creative image generation

## Endpoints

### Generate Image

- **URL**: `POST /api/generate`
- **Description**: Generate images from text prompts
- **Authentication**: None required

**Request Format:**

```json
{
  "prompt": "string (required)",
  "style": "realistic|artistic|cartoon|abstract|vintage|futuristic (optional, default: realistic)",
  "dimensions": "string (optional, default: 1024x1024)",
  "quality": "high|medium|low (optional, default: high)"
}
```

**Response Format:**

```json
{
  "success": true,
  "image": "base64_encoded_image_data",
  "metadata": {
    "prompt": "string",
    "enhanced_prompt": "string",
    "style": "string",
    "dimensions": "string",
    "quality": "string",
    "generation_time": "number",
    "agent": "string"
  }
}
```

### Enhance Image

- **URL**: `POST /api/enhance`
- **Description**: Enhance existing images
- **Authentication**: None required

**Request Format:**

- Content-Type: `multipart/form-data`
- Body: Image file + enhancement parameters

**Parameters:**

- `image`: Image file (required)
- `enhancement_type`: upscale|sharpen|color_enhance (optional, default: upscale)

**Response Format:**

```json
{
  "success": true,
  "image": "base64_encoded_enhanced_image",
  "metadata": {
    "enhancement_type": "string",
    "original_size": "number",
    "processed_size": "number",
    "processing_time": "number",
    "agent": "string"
  }
}
```

## Usage Examples

### Generate a Realistic Image

```javascript
const response = await fetch("http://localhost:3001/api/generate", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    prompt: "A beautiful sunset over mountains",
    style: "realistic",
    dimensions: "1024x1024",
  }),
});

const result = await response.json();
// result.image contains base64 encoded image
```

### Generate an Artistic Image

```javascript
const response = await fetch("http://localhost:3001/api/generate", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    prompt: "A magical forest with glowing mushrooms",
    style: "artistic",
    dimensions: "512x512",
  }),
});
```

### Enhance an Image

```javascript
const formData = new FormData();
formData.append("image", imageFile);
formData.append("enhancement_type", "upscale");

const response = await fetch("http://localhost:3001/api/enhance", {
  method: "POST",
  body: formData,
});

const result = await response.json();
// result.image contains enhanced base64 encoded image
```

## Configuration

- **Model**: Gemini 1.5 Flash
- **Max File Size**: 10MB
- **Supported Formats**: JPG, JPEG, PNG, WebP
- **Default Dimensions**: 1024x1024
- **Styles Available**: realistic, artistic, cartoon, abstract, vintage, futuristic

## Error Handling

The agent returns structured error responses:

```json
{
  "error": "Error type",
  "message": "Human readable error message",
  "code": 400
}
```

Common error codes:

- `400`: Bad Request (missing parameters, invalid format)
- `500`: Internal Server Error (generation failed, processing error)

## Integration Notes

- This agent should be started on port 3001
- The main agent can discover this agent via the `/api/info` endpoint
- Images are returned as base64 encoded strings for easy integration
- The agent supports CORS for cross-origin requests
