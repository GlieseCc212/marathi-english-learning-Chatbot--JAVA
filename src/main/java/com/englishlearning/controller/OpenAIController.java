package com.englishlearning.controller;

import com.englishlearning.service.OpenAIService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/openai")
public class OpenAIController {

    @Autowired
    private OpenAIService openAIService;

    @PostMapping("/generate")
    public ResponseEntity<Map<String, String>> generateResponse(@RequestBody Map<String, String> request) {
        try {
            String prompt = request.get("prompt");
            String response = openAIService.generateResponse(prompt);
            return ResponseEntity.ok(Map.of("response", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
} 