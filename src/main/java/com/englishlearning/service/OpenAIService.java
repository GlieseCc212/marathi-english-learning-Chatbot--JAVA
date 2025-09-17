package com.englishlearning.service;

import com.theokanning.openai.completion.chat.ChatCompletionRequest;
import com.theokanning.openai.completion.chat.ChatMessage;
import com.theokanning.openai.service.OpenAiService;
import org.springframework.stereotype.Service;

import java.util.Arrays;

@Service
public class OpenAIService {
    private final OpenAiService openAiService;

    public OpenAIService(OpenAiService openAiService) {
        this.openAiService = openAiService;
    }

    public String generateResponse(String prompt) {
        ChatCompletionRequest request = ChatCompletionRequest.builder()
            .model("gpt-3.5-turbo")
            .messages(Arrays.asList(
                new ChatMessage("system", "You are a helpful English language learning assistant."),
                new ChatMessage("user", prompt)
            ))
            .temperature(0.7)
            .build();

        try {
            return openAiService.createChatCompletion(request)
                .getChoices().get(0)
                .getMessage().getContent();
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate response from OpenAI", e);
        }
    }
} 