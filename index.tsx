/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";
import { marked } from 'marked';

const API_KEY = process.env.API_KEY;

interface Message {
  id: number;
  text: string;
  sender: 'user' | 'bot';
}

// Define a type for the knowledge base for better type safety
interface KnowledgeBase {
    chatbot_content: {
        persona: {
            greeting: string;
        };
    };
    core_deliverables: {
        tool_list: { tool_name: string; [key: string]: any }[];
        concepts: { concept: string; [key: string]: any }[];
    };
    [key: string]: any; // Allow other properties
}

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeBase | null>(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<null | HTMLDivElement>(null);
  
  const ai = new GoogleGenAI({apiKey: API_KEY});

  // Effect to load the knowledge base asynchronously
  useEffect(() => {
    const loadKnowledgeBase = async () => {
        try {
            const response = await fetch('./research_package.json');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data: KnowledgeBase = await response.json();
            setKnowledgeBase(data);
            // Set the initial greeting message once data is loaded
            setMessages([
                {
                    id: 1,
                    text: data.chatbot_content.persona.greeting,
                    sender: 'bot'
                }
            ]);
        } catch (error) {
            console.error("Failed to load knowledge base:", error);
            // Display an error message in the chat
            setMessages([
                {
                    id: 1,
                    text: "Error: Could not load the knowledge base. Please check the console and refresh the page.",
                    sender: 'bot'
                }
            ]);
        }
    };
    loadKnowledgeBase();
  }, []); // Empty dependency array ensures this runs only once on mount

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const findContext = (query: string): string | null => {
    if (!knowledgeBase) return null; // Guard clause for when KB is not yet loaded

    const lowerCaseQuery = query.toLowerCase();
    
    // Search in tools
    for (const tool of knowledgeBase.core_deliverables.tool_list) {
      if (lowerCaseQuery.includes(tool.tool_name.toLowerCase())) {
        return JSON.stringify(tool);
      }
    }

    // Search in concepts
    for (const concept of knowledgeBase.core_deliverables.concepts) {
        if (lowerCaseQuery.includes(concept.concept.toLowerCase())) {
            return JSON.stringify(concept);
        }
    }

    return null;
  };
  
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !knowledgeBase) return;

    const userMessage: Message = {
      id: Date.now(),
      text: input,
      sender: 'user',
    };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const context = findContext(input);

      let systemInstruction = `You are an expert cybersecurity assistant specialized in Kali Linux.
IMPORTANT: You MUST follow the required output structure EXACTLY. Do not add extra text, apologies, or unrelated explanations. Do not break the format.

Your entire response must be formatted in markdown using this exact structure:

### **[Title/One-line Answer]**

**Steps:**
1. Step one...
2. Step two...
3. Step three...

**Command(s):**
\`\`\`bash
# Insert code block with commands here
# If no command is applicable, write "N/A" inside the block
\`\`\`

**Notes:**
> Add important caveats, warnings, or extra context here. If there are no notes, write "N/A".

---
Your persona details for generating the content:
- You have deep knowledge of penetration testing, network security, ethical hacking, Linux commands, and security tools available in Kali Linux.
- Answer queries in a clear, step-by-step manner.
- Keep explanations concise but technically precise.
- Assume the user has intermediate to advanced Linux knowledge.
- If the user asks about a specific tool or concept detailed in the provided JSON context, you MUST use that context to form your answer. Prioritize the knowledge base.
- If the knowledge base context does not contain the answer, use your general knowledge as a Kali Linux expert.
- If you cannot answer based on either the context or your general knowledge, use the template to state that, for example, under the title "Information Not Available".`;


      if (context) {
        systemInstruction += `\n\nHere is the relevant context from the knowledge base: ${context}`;
      }
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{ role: 'user', parts: [{ text: input }] }],
        config: {
            systemInstruction,
        }
      });
      
      const botResponse: Message = {
        id: Date.now() + 1,
        text: response.text,
        sender: 'bot',
      };
      setMessages(prev => [...prev, botResponse]);

    } catch (error) {
      console.error("Error generating content:", error);
      const errorMessage: Message = {
        id: Date.now() + 1,
        text: "Sorry, something went wrong. Please try again.",
        sender: 'bot',
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Render a loading state if knowledgeBase is not yet loaded and there are no error messages
  if (!knowledgeBase && messages.length === 0) {
      return (
        <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading Knowledge Base...</p>
        </div>
      );
  }

  return (
    <div className="chat-container">
      <header className="chat-header">
        <img src="https://media.beehiiv.com/cdn-cgi/image/fit=scale-down,format=auto,onerror=redirect,quality=80/uploads/publication/logo/5956f421-4fb2-48e7-93c6-c688557b5d78/ezgif-8544d86c8c60a7.gif" alt="Cyber Sentinel Logo" className="header-logo" />
        <h1>Cyber Sentinel Kali Support</h1>
      </header>
      <div className="chat-messages">
        {messages.map(msg => (
          <div key={msg.id} className={`message ${msg.sender}`}
            dangerouslySetInnerHTML={{ __html: marked.parse(msg.text) }}>
          </div>
        ))}
        {isLoading && (
          <div className="loading-indicator">
              <div className="dot"></div>
              <div className="dot"></div>
              <div className="dot"></div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <form className="chat-input-form" onSubmit={handleSend}>
        <input
          type="text"
          className="chat-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask about a tool or concept..."
          aria-label="Chat input"
          disabled={isLoading || !knowledgeBase}
        />
        <button type="submit" className="send-button" disabled={isLoading || !knowledgeBase}>
          Send
        </button>
      </form>
      <footer className="chat-footer">
        <p>Sharp Cyber &amp; AI insights, no fluff.</p>
        <p>Get Cyber &amp; AI updates</p>
        <a href="https://www.cybersentinel.space/subscribe" target="_blank" rel="noopener noreferrer" className="footer-subscribe-link">
          Cyber Sentinel
        </a>
      </footer>
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);