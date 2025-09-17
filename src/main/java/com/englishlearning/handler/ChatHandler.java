package com.englishlearning.handler;

import com.englishlearning.service.OpenAIService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class ChatHandler extends TextWebSocketHandler {

    private final OpenAIService openAIService;
    private final ObjectMapper objectMapper;
    private final Map<String, WebSocketSession> sessions = new ConcurrentHashMap<>();

    public ChatHandler(OpenAIService openAIService) {
        this.openAIService = openAIService;
        this.objectMapper = new ObjectMapper();
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sessions.put(session.getId(), session);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        try {
            String payload = message.getPayload();
            
            // Try to parse as JSON first
            try {
                Map<String, Object> messageData = objectMapper.readValue(payload, Map.class);
                String messageType = (String) messageData.get("type");
                
                if ("PRACTICE_CONTEXT".equals(messageType)) {
                    // Handle practice context message
                    String practiceText = (String) messageData.get("text");
                    String focus = (String) messageData.get("focus");
                    
                    String response = generatePracticeTips(practiceText, focus);
                    session.sendMessage(new TextMessage(response));
                    return;
                }
            } catch (Exception e) {
                // Not JSON or different format, treat as regular chat message
            }
            
            // Regular chat message handling
            String response = openAIService.generateResponse(payload);
            session.sendMessage(new TextMessage(response));
            
        } catch (Exception e) {
            e.printStackTrace();
            session.sendMessage(new TextMessage("Sorry, I encountered an error. Please try again."));
        }
    }

    private String generatePracticeTips(String text, String focus) {
        String prompt = String.format(
            "As a pronunciation coach, provide specific tips for practicing this phrase: '%s'. " +
            "Focus area: %s. Keep the response concise and practical, focusing on pronunciation aspects.",
            text, focus
        );
        
        try {
            return openAIService.generateResponse(prompt);
        } catch (Exception e) {
            return "Focus on clear pronunciation and natural rhythm. Listen to the phrase and try to match the intonation pattern.";
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, org.springframework.web.socket.CloseStatus status) {
        sessions.remove(session.getId());
    }
} 