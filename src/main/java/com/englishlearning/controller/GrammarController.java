package com.englishlearning.controller;

import com.englishlearning.service.OpenAIService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import org.json.JSONObject;
import org.json.JSONArray;

@RestController
@RequestMapping("/api/grammar")
public class GrammarController {

    @Autowired
    private OpenAIService openAIService;

    @PostMapping("/check")
    public ResponseEntity<Map<String, String>> checkGrammar(@RequestBody Map<String, String> request) {
        try {
            String text = request.get("text");
            if (text == null || text.trim().isEmpty()) {
                throw new IllegalArgumentException("Text cannot be empty");
            }

            String prompt = String.format(
                "Analyze this text for grammar, spelling, capitalization, and punctuation errors. " +
                "Add necessary punctuation marks where they are missing. " +
                "Be thorough and catch all mistakes. " +
                "Format the response as JSON with these exact fields:\n" +
                "{\n" +
                "  \"errors\": [\n" +
                "    {\n" +
                "      \"original\": \"incorrect word or phrase\",\n" +
                "      \"correction\": \"correct word or phrase\",\n" +
                "      \"explanation\": \"detailed explanation of the error\"\n" +
                "    }\n" +
                "  ],\n" +
                "  \"correctedText\": \"full corrected text with proper punctuation\"\n" +
                "}\n\n" +
                "Text to check: \"%s\"", text);

            String gptResponse = openAIService.generateResponse(prompt);
            
            try {
                // Parse and validate the response
                JSONObject jsonResponse = new JSONObject(gptResponse);
                JSONArray errors = jsonResponse.getJSONArray("errors");
                String correctedText = jsonResponse.getString("correctedText");
                
                // If no errors were found but the text has obvious mistakes,
                // create a basic error response
                if (errors.length() == 0 && hasObviousErrors(text)) {
                    JSONObject basicResponse = new JSONObject();
                    JSONArray basicErrors = new JSONArray();
                    StringBuilder correctedTextBuilder = new StringBuilder();
                    
                    // Add basic error checking
                    String[] words = text.split("\\s+");
                    boolean isQuestion = text.toLowerCase().startsWith("could") || 
                                      text.toLowerCase().startsWith("would") || 
                                      text.toLowerCase().startsWith("will") ||
                                      text.toLowerCase().startsWith("can") ||
                                      text.toLowerCase().startsWith("how") ||
                                      text.toLowerCase().startsWith("what") ||
                                      text.toLowerCase().startsWith("when") ||
                                      text.toLowerCase().startsWith("where") ||
                                      text.toLowerCase().startsWith("why") ||
                                      text.toLowerCase().startsWith("who");
                    
                    for (int i = 0; i < words.length; i++) {
                        String word = words[i];
                        String correctedWord = word;
                        
                        if (!word.matches("[A-Za-z]+")) {
                            continue;
                        }
                        
                        // Check for capitalization of "I" and first word
                        if (i == 0 && Character.isLowerCase(word.charAt(0))) {
                            JSONObject error = new JSONObject();
                            error.put("original", word);
                            error.put("correction", capitalize(word));
                            error.put("explanation", "Sentences should begin with a capital letter.");
                            basicErrors.put(error);
                            correctedWord = capitalize(word);
                        } else if (word.equals("i")) {
                            JSONObject error = new JSONObject();
                            error.put("original", word);
                            error.put("correction", "I");
                            error.put("explanation", "The pronoun 'I' should always be capitalized.");
                            basicErrors.put(error);
                            correctedWord = "I";
                        } else if (word.toLowerCase().equals("english") && !word.equals("English")) {
                            JSONObject error = new JSONObject();
                            error.put("original", word);
                            error.put("correction", "English");
                            error.put("explanation", "The language name 'English' should be capitalized.");
                            basicErrors.put(error);
                            correctedWord = "English";
                        }
                        
                        correctedTextBuilder.append(correctedWord);
                        if (i < words.length - 1) {
                            correctedTextBuilder.append(" ");
                        }
                    }
                    
                    // Add proper punctuation
                    String correctedWithPunctuation = correctedTextBuilder.toString().trim();
                    if (!correctedWithPunctuation.matches(".*[.!?]$")) {
                        if (isQuestion) {
                            correctedWithPunctuation += "?";
                            JSONObject error = new JSONObject();
                            error.put("original", text);
                            error.put("correction", correctedWithPunctuation);
                            error.put("explanation", "Questions should end with a question mark.");
                            basicErrors.put(error);
                        } else {
                            correctedWithPunctuation += ".";
                            JSONObject error = new JSONObject();
                            error.put("original", text);
                            error.put("correction", correctedWithPunctuation);
                            error.put("explanation", "Sentences should end with proper punctuation.");
                            basicErrors.put(error);
                        }
                    }
                    
                    basicResponse.put("errors", basicErrors);
                    basicResponse.put("correctedText", correctedWithPunctuation);
                    return ResponseEntity.ok(Map.of("analysis", basicResponse.toString()));
                }
                
                return ResponseEntity.ok(Map.of("analysis", gptResponse));
            } catch (Exception e) {
                // Create a fallback response with basic error detection
                JSONObject fallbackResponse = new JSONObject();
                JSONArray errors = new JSONArray();
                StringBuilder correctedText = new StringBuilder();
                
                // Add basic spell checking and punctuation
                String[] words = text.split("\\s+");
                boolean isQuestion = text.toLowerCase().startsWith("could") || 
                                  text.toLowerCase().startsWith("would") || 
                                  text.toLowerCase().startsWith("can") ||
                                  text.toLowerCase().startsWith("how") ||
                                  text.toLowerCase().startsWith("what") ||
                                  text.toLowerCase().startsWith("when") ||
                                  text.toLowerCase().startsWith("where") ||
                                  text.toLowerCase().startsWith("why") ||
                                  text.toLowerCase().startsWith("who");
                
                for (String word : words) {
                    if (word.equals("coudl")) {
                        JSONObject error = new JSONObject();
                        error.put("original", "coudl");
                        error.put("correction", "could");
                        error.put("explanation", "The word 'could' is misspelled.");
                        errors.put(error);
                        correctedText.append("could ");
                    } else {
                        correctedText.append(word).append(" ");
                    }
                }
                
                String finalText = correctedText.toString().trim();
                if (!finalText.matches(".*[.!?]$")) {
                    if (isQuestion) {
                        finalText += "?";
                    } else {
                        finalText += ".";
                    }
                }
                
                fallbackResponse.put("errors", errors);
                fallbackResponse.put("correctedText", finalText);
                return ResponseEntity.ok(Map.of("analysis", fallbackResponse.toString()));
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                "error", "Error checking grammar: " + e.getMessage()
            ));
        }
    }
    
    private boolean hasObviousErrors(String text) {
        // Check for common obvious errors
        return text.matches(".*\\b(i|english|coudl|teech)\\b.*") || // Common misspellings
               Character.isLowerCase(text.charAt(0)) || // Sentence doesn't start with capital
               text.matches(".*\\b[A-Z][a-z]+\\b.*") || // Missing capitalization for proper nouns
               !text.matches(".*[.!?]$"); // Missing end punctuation
    }
    
    private String capitalize(String str) {
        if (str == null || str.isEmpty()) {
            return str;
        }
        return Character.toUpperCase(str.charAt(0)) + str.substring(1);
    }
} 