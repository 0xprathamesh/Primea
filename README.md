# AI Assistant - Main Agent

A production-grade chat interface application built with Next.js, shadcn/ui, and OpenAI integration.

## Features

- **Sleek UI Design**: Modern, clean interface with no rounded corners
- **Real-time Chat**: Interactive chat interface with OpenAI GPT-4 integration
- **Advanced Prompt System**: Multiple AI templates with smart selection
- **Multiple Output Formats**: JSON, Markdown, Plain Text, and Structured responses
- **Enhanced Loading States**: Real-time processing indicators and status tracking
- **System Monitoring**: Live queue status and connection monitoring
- **Assistant Agent System**: Extensible architecture for multiple AI assistants
- **Production Ready**: Built with TypeScript, Tailwind CSS, and shadcn/ui components

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- OpenAI API key

### Installation

1. Install dependencies:

```bash
npm install
```

2. Set up environment variables:
   Create a `.env.local` file in the root directory:

```
OPENAI_API_KEY=sk-proj-********
```

**Note**: The API key is already configured in the code, but it's recommended to use environment variables for production.

3. Run the development server:

```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
agentic_ai/
├── app/
│   ├── api/chat/          # Chat API endpoints
│   ├── globals.css        # Global styles (no rounded corners)
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Main page
├── components/
│   ├── ui/                # shadcn/ui components
│   ├── chat-interface.tsx # Main chat component
│   └── format-demo.tsx    # Output format demo
├── lib/
│   ├── openai.ts          # OpenAI integration
│   └── utils.ts           # Utility functions
├── agents/                # Assistant agent definitions
│   ├── sample-agent.md    # Sample agent structure
│   └── image-generator.md # Image generation agent
├── image-agent/           # Image Generation Agent
│   ├── server.js          # Express server
│   ├── package.json       # Dependencies
│   └── README.md          # Agent documentation
├── start-agents.sh        # Startup script for all agents
├── test-integration.js    # Integration testing
└── public/                # Static assets
```

## Assistant Agent System

The application supports multiple assistant agents that can be added to the main agent. Each agent is defined in the `agents/` folder as a markdown file containing:

- API information
- Capabilities
- Response format
- Usage examples
- Configuration

### Available Assistant Agents

#### Image Generation Agent

- **Port**: 3001
- **Capabilities**: Text-to-image generation, image enhancement, style transfer
- **API**: RESTful endpoints for image generation and processing
- **Integration**: Automatic discovery and routing from main agent

### Starting All Agents

Use the provided startup script to run both the main agent and assistant agents:

```bash
./start-agents.sh
```

This will start:

- Main AI Agent on port 3000
- Image Generation Agent on port 3001

### Agent Routing System

The application features a sophisticated agent routing system that automatically delegates tasks to specialized agents:

#### Intelligent Agent Selection

- **Capability Matching**: Analyzes user queries to identify required capabilities
- **Keyword Detection**: Uses advanced keyword matching to route requests
- **Priority-Based Routing**: Routes to the most appropriate agent based on capability priority
- **Fallback Handling**: Gracefully falls back to main AI if no suitable agent is found

#### Supported Agent Types

- **Image Generation**: Create, edit, and manipulate images using Gemini AI
- **Text Processing**: Write, edit, summarize, and analyze text content
- **Data Analysis**: Process, analyze, and visualize data
- **Code Generation**: Write, debug, and optimize code
- **File Processing**: Handle various file formats and conversions
- **API Integration**: Connect and integrate with external services

#### Agent Management

- **Dynamic Discovery**: Automatically discovers available agents from .md files
- **Health Monitoring**: Real-time status checking of all agents
- **Load Balancing**: Distributes requests across available agents
- **Error Recovery**: Handles agent failures gracefully with fallback options

### Assistant Management

The application includes a comprehensive assistant management system:

#### Right-Side Slider Panel

- **Access**: Click the "+" button in the header, then "View Assistants"
- **Features**:
  - View all available assistants with real-time status
  - See capabilities, endpoints, and configuration
  - Refresh assistant status
  - Add new assistants

#### Adding New Assistants

- **Form-Based Creation**: Use the "Add" tab in the slider
- **Auto-Generated Documentation**: Creates proper .md files in the agents folder
- **Validation**: Ensures all required fields are provided
- **Integration Ready**: Automatically discovers new agents

#### Assistant Discovery

- **Automatic Detection**: Scans the agents folder for .md files
- **Health Monitoring**: Pings each agent's health endpoint
- **Status Tracking**: Shows online/offline status in real-time
- **API Integration**: Standardized communication with all agents

## Technology Stack

- **Framework**: Next.js 15 with App Router
- **UI Components**: shadcn/ui with Radix UI primitives
- **Styling**: Tailwind CSS (no rounded corners)
- **AI Integration**: OpenAI GPT-4 with advanced prompt management
- **Language**: TypeScript
- **Icons**: Lucide React

## Advanced Features

### AI Templates

- **General Assistant**: Versatile responses for everyday queries
- **Technical Expert**: Specialized in software development and architecture
- **Creative Writer**: Content creation and creative writing
- **Data Analyst**: Statistical analysis and data insights
- **Customer Support**: Empathetic customer service responses

### Output Formats

- **JSON**: Structured data with syntax highlighting
- **Markdown**: Rich text with headers, lists, and formatting
- **Structured**: Organized content with clear sections
- **Plain Text**: Simple text without special formatting

### System Monitoring

- Real-time connection status
- Queue length monitoring
- Response time tracking
- Token usage analytics
- Priority-based processing

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Adding New Assistant Agents

1. Create a new markdown file in the `agents/` folder
2. Define the agent's capabilities, API endpoints, and response format
3. Implement the agent's API endpoint in `app/api/assistants/`
4. Update the main agent to discover and route to the new assistant

## License

MIT License
