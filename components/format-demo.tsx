"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface FormatDemoProps {
  onSelectFormat: (
    format: "json" | "markdown" | "plain" | "structured"
  ) => void;
  currentFormat: string;
}

export default function FormatDemo({
  onSelectFormat,
  currentFormat,
}: FormatDemoProps) {
  const demos = [
    {
      format: "json" as const,
      title: "JSON Format",
      description: "Structured data with syntax highlighting",
      example: '{"name": "John", "age": 30, "city": "New York"}',
    },
    {
      format: "markdown" as const,
      title: "Markdown Format",
      description: "Rich text with headers, lists, and formatting",
      example:
        "# Header\n## Subheader\n- List item 1\n- List item 2\n\n**Bold text**",
    },
    {
      format: "structured" as const,
      title: "Structured Format",
      description: "Organized content with clear sections",
      example:
        "## Analysis\n\n### Key Findings\n1. Finding one\n2. Finding two\n\n### Recommendations\n- Action item 1\n- Action item 2",
    },
    {
      format: "plain" as const,
      title: "Plain Text",
      description: "Simple text without special formatting",
      example:
        "This is a simple plain text response without any special formatting or structure.",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {demos.map((demo) => (
        <Card
          key={demo.format}
          className={`cursor-pointer transition-all ${
            currentFormat === demo.format
              ? "ring-2 ring-primary border-primary"
              : "hover:border-primary/50"
          }`}
          onClick={() => onSelectFormat(demo.format)}
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">{demo.title}</CardTitle>
              {currentFormat === demo.format && (
                <Badge variant="default" className="text-xs">
                  Selected
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{demo.description}</p>
          </CardHeader>
          <CardContent className="pt-0">
            <pre className="text-xs bg-muted p-2 overflow-x-auto text-muted-foreground">
              {demo.example}
            </pre>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
