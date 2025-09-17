package com.englishlearning.config;

import com.englishlearning.handler.ChatHandler;
import com.englishlearning.service.OpenAIService;
import com.theokanning.openai.service.OpenAiService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class AppConfig implements WebSocketConfigurer {

    @Value("${openai.api.key}")
    private String openaiApiKey;

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(chatHandler(), "/ws/chat")
                .setAllowedOrigins("*");
    }

    @Bean
    public ChatHandler chatHandler() {
        return new ChatHandler(openAIService());
    }

    @Bean
    public OpenAIService openAIService() {
        OpenAiService openAiService = new OpenAiService(openaiApiKey);
        return new OpenAIService(openAiService);
    }
} 