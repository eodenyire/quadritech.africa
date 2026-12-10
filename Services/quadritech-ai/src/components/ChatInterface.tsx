import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

interface Message {
  id: number;
  role: "user" | "assistant" | "system";
  content: string;
  tokensUsed?: number;
  createdAt?: string;
}

interface ChatInterfaceProps {
  conversationId: number;
  onSendMessage: (content: string) => Promise<void>;
  messages: Message[];
  isLoading?: boolean;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  conversationId,
  onSendMessage,
  messages,
  isLoading = false,
}) => {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || sending) return;

    const message = input.trim();
    setInput("");
    setSending(true);

    try {
      await onSendMessage(message);
    } catch (error) {
      console.error("Failed to send message:", error);
      setInput(message); // Restore input on error
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow">
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <p>Start a conversation by sending a message</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <Card
                className={`max-w-xs lg:max-w-md px-4 py-2 ${
                  msg.role === "user"
                    ? "bg-blue-500 text-white rounded-bl-lg rounded-tl-lg rounded-tr-lg"
                    : "bg-gray-100 text-gray-900 rounded-br-lg rounded-bl-lg rounded-tl-lg"
                }`}
              >
                <p className="text-sm">{msg.content}</p>
                {msg.tokensUsed && (
                  <p className="text-xs opacity-70 mt-1">Tokens: {msg.tokensUsed}</p>
                )}
              </Card>
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex justify-start">
            <Card className="px-4 py-2 bg-gray-100">
              <Spinner className="w-4 h-4" />
            </Card>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t p-4 space-y-2">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            placeholder="Type your message..."
            disabled={sending || isLoading}
            className="flex-1"
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || sending || isLoading}
            className="px-6"
          >
            {sending ? "Sending..." : "Send"}
          </Button>
        </div>
        <p className="text-xs text-gray-500">Shift+Enter for new line</p>
      </div>
    </div>
  );
};
