package com.englishlearning.controller;

import com.englishlearning.model.AccentPracticeResult;
import com.englishlearning.repository.AccentPracticeRepository;
import com.englishlearning.service.OpenAIService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/accent")
@CrossOrigin(origins = "*")
public class AccentController {

    @Autowired
    private AccentPracticeRepository repository;

    @Autowired
    private OpenAIService openAIService;

    @Value("${openai.api.key}")
    private String openaiApiKey;

    private final RestTemplate restTemplate = new RestTemplate();
    private final String OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";

    private Map<String, List<PracticePhrase>> phrasesCache = new HashMap<>();
    private LocalDateTime lastCacheUpdate;

    @GetMapping("/phrase")
    public ResponseEntity<?> getRandomPhrase(@RequestParam(defaultValue = "MEDIUM") String difficulty) {
        try {
            // Check if cache needs refresh (every 24 hours)
            if (phrasesCache.isEmpty() || lastCacheUpdate == null || 
                LocalDateTime.now().minusHours(24).isAfter(lastCacheUpdate)) {
                refreshPhrasesCache();
            }

            List<PracticePhrase> phrases = phrasesCache.getOrDefault(difficulty, phrasesCache.get("MEDIUM"));
            if (phrases == null || phrases.isEmpty()) {
                return ResponseEntity.ok(getFallbackPhrase(difficulty));
            }

            Random random = new Random();
            PracticePhrase phrase = phrases.get(random.nextInt(phrases.size()));
            return ResponseEntity.ok(phrase);
        } catch (Exception e) {
            return ResponseEntity.ok(getFallbackPhrase(difficulty));
        }
    }

    private void refreshPhrasesCache() {
        try {
            // Generate phrases for each difficulty level
            phrasesCache.put("LOW", generatePhrases("Generate 5 simple English phrases for beginners. Focus on basic greetings and everyday situations."));
            phrasesCache.put("MEDIUM", generatePhrases("Generate 5 intermediate English phrases. Include common idioms and business expressions."));
            phrasesCache.put("HIGH", generatePhrases("Generate 5 challenging English tongue twisters and complex sentences with difficult pronunciation."));
            lastCacheUpdate = LocalDateTime.now();
        } catch (Exception e) {
            // If API fails, use fallback phrases
            initializeFallbackPhrases();
        }
    }

    private List<PracticePhrase> generatePhrases(String prompt) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(openaiApiKey);

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("model", "gpt-3.5-turbo");
        requestBody.put("messages", Arrays.asList(
            Map.of("role", "system", "content", "You are a language learning assistant. Provide practice phrases with their focus areas."),
            Map.of("role", "user", "content", prompt)
        ));
        requestBody.put("temperature", 0.7);

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(requestBody, headers);

        try {
            ResponseEntity<Map> response = restTemplate.postForEntity(OPENAI_API_URL, request, Map.class);
            List<Map<String, Object>> choices = (List<Map<String, Object>>) response.getBody().get("choices");
            Map<String, Object> message = (Map<String, Object>) choices.get(0).get("message");
            String content = (String) message.get("content");

            return parsePhrases(content);
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }

    private List<PracticePhrase> parsePhrases(String content) {
        List<PracticePhrase> phrases = new ArrayList<>();
        String[] lines = content.split("\n");
        
        for (String line : lines) {
            if (line.trim().isEmpty()) continue;
            
            // Remove numbers, dots, quotes, and expressions in parentheses
            line = line.replaceAll("^\\d+\\.\\s*", "") // Remove leading numbers and dots
                      .replaceAll("\"", "") // Remove quotes
                      .replaceAll("\\([^)]*\\)", "") // Remove expressions in parentheses
                      .trim();
            
            // Assuming format: "Phrase - Focus"
            String[] parts = line.split("-");
            if (parts.length >= 2) {
                String phrase = parts[0].trim();
                String focus = parts[1].trim();
                // Additional cleanup
                phrase = cleanupPhrase(phrase);
                phrases.add(new PracticePhrase(phrase, focus));
            } else {
                String phrase = line.trim();
                // Additional cleanup
                phrase = cleanupPhrase(phrase);
                phrases.add(new PracticePhrase(phrase, "General pronunciation practice"));
            }
        }
        
        return phrases;
    }

    private String cleanupPhrase(String phrase) {
        return phrase.replaceAll("['\"]", "") // Remove apostrophes and quotes
                    .replaceAll("\\([^)]*\\)", "") // Remove parentheses and content inside
                    .replaceAll("\\s+", " ") // Fix multiple spaces
                    .replaceAll("^\\d+\\s*", "") // Remove leading numbers
                    .replaceAll("[.,!?;:]", "") // Remove punctuation marks
                    .trim();
    }

    private void initializeFallbackPhrases() {
        phrasesCache.put("LOW", Arrays.asList(
            new PracticePhrase("Hello how are you today", "Basic greeting"),
            new PracticePhrase("Could you please help me", "Polite request"),
            new PracticePhrase("I would like a cup of coffee", "Restaurant order"),
            new PracticePhrase("Nice to meet you", "Introduction"),
            new PracticePhrase("Have a great day", "Farewell")
        ));

        phrasesCache.put("MEDIUM", Arrays.asList(
            new PracticePhrase("The weather is quite unpredictable today", "Weather description"),
            new PracticePhrase("I really appreciate your assistance", "Professional communication"),
            new PracticePhrase("Could you please explain that again", "Clarification request"),
            new PracticePhrase("Lets schedule a meeting next week", "Business communication"),
            new PracticePhrase("That is an interesting point of view", "Discussion")
        ));

        phrasesCache.put("HIGH", Arrays.asList(
            new PracticePhrase("Peter Piper picked a peck of pickled peppers", "P sound practice"),
            new PracticePhrase("She sells seashells by the seashore", "S sound practice"),
            new PracticePhrase("How much wood would a woodchuck chuck", "W sound practice"),
            new PracticePhrase("Thirty three thundering thoroughbreds", "TH sound practice"),
            new PracticePhrase("The sixth sick sheiks sixth sheep is sick", "Complex sounds")
        ));
    }

    private PracticePhrase getFallbackPhrase(String difficulty) {
        initializeFallbackPhrases();
        List<PracticePhrase> phrases = phrasesCache.get(difficulty);
        return phrases.get(new Random().nextInt(phrases.size()));
    }

    @PostMapping("/check")
    public ResponseEntity<Map<String, Object>> checkAccent(@RequestBody Map<String, String> request) {
        try {
            // Clean the input texts first
            String spokenText = cleanupPhrase(request.get("spokenText"));
            String targetText = cleanupPhrase(request.get("targetText"));

            // Get pronunciation feedback from GPT
            String prompt = String.format(
                "Analyze the pronunciation similarity between the target phrase and spoken attempt. " +
                "Target: %s\nSpoken: %s\n" +  // Removed quotes to avoid confusion
                "Provide feedback in JSON format with fields: " +
                "accuracy (percentage), feedback (specific pronunciation tips), " +
                "wordByWord (array of word-level analysis).", 
                targetText, spokenText
            );

            String response = openAIService.generateResponse(prompt);

            // Save the practice result
            AccentPracticeResult result = new AccentPracticeResult();
            result.setSpokenText(spokenText);
            result.setTargetText(targetText);
            result.setPracticeDate(LocalDateTime.now());
            
            try {
                // Try to parse the accuracy from the GPT response
                // This assumes the response is in JSON format with an "accuracy" field
                org.json.JSONObject jsonResponse = new org.json.JSONObject(response);
                double accuracy = jsonResponse.getDouble("accuracy");
                result.setAccuracy(accuracy);
                result.setFeedback(jsonResponse.getString("feedback"));
            } catch (Exception e) {
                // If parsing fails, calculate a basic accuracy score
                double basicAccuracy = calculateBasicAccuracy(targetText, spokenText);
                result.setAccuracy(basicAccuracy);
                result.setFeedback("Practice more to improve pronunciation.");
            }

            repository.save(result);
            return ResponseEntity.ok(Map.of("analysis", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                "error", "Error analyzing accent: " + e.getMessage()
            ));
        }
    }

    private double calculateBasicAccuracy(String targetText, String spokenText) {
        // Remove all punctuation including apostrophes and convert to lowercase for comparison
        targetText = targetText.toLowerCase().replaceAll("[^a-z\\s]", "").trim();
        spokenText = spokenText.toLowerCase().replaceAll("[^a-z\\s]", "").trim();

        String[] targetWords = targetText.split("\\s+");
        String[] spokenWords = spokenText.split("\\s+");

        int matchingWords = 0;
        int totalWords = targetWords.length;

        for (String targetWord : targetWords) {
            for (String spokenWord : spokenWords) {
                if (calculateWordSimilarity(targetWord, spokenWord) >= 0.8) {
                    matchingWords++;
                    break;
                }
            }
        }

        return (matchingWords * 100.0) / totalWords;
    }

    private double calculateWordSimilarity(String word1, String word2) {
        int distance = levenshteinDistance(word1, word2);
        int maxLength = Math.max(word1.length(), word2.length());
        return maxLength == 0 ? 1.0 : (maxLength - distance) / (double) maxLength;
    }

    private int levenshteinDistance(String word1, String word2) {
        int m = word1.length();
        int n = word2.length();
        int[][] dp = new int[m + 1][n + 1];

        for (int i = 0; i <= m; i++) {
            dp[i][0] = i;
        }
        for (int j = 0; j <= n; j++) {
            dp[0][j] = j;
        }

        for (int i = 1; i <= m; i++) {
            for (int j = 1; j <= n; j++) {
                if (word1.charAt(i - 1) == word2.charAt(j - 1)) {
                    dp[i][j] = dp[i - 1][j - 1];
                } else {
                    dp[i][j] = 1 + Math.min(dp[i - 1][j - 1],
                                  Math.min(dp[i - 1][j], dp[i][j - 1]));
                }
            }
        }

        return dp[m][n];
    }

    @GetMapping("/progress")
    public ResponseEntity<?> getProgress() {
        LocalDateTime endDate = LocalDateTime.now();
        LocalDateTime startDate = endDate.minusDays(30);

        List<AccentPracticeResult> results = repository.findByPracticeDateBetweenOrderByPracticeDateAsc(startDate, endDate);
        
        Map<String, Object> response = new HashMap<>();
        
        if (results.isEmpty()) {
            response.put("totalPractices", 0);
            response.put("averageAccuracy", 0.0);
            response.put("bestScore", 0.0);
            response.put("dates", new ArrayList<>());
            response.put("accuracies", new ArrayList<>());
            return ResponseEntity.ok(response);
        }

        double averageAccuracy = results.stream()
                .mapToDouble(AccentPracticeResult::getAccuracy)
                .average()
                .orElse(0.0);

        double bestScore = results.stream()
                .mapToDouble(AccentPracticeResult::getAccuracy)
                .max()
                .orElse(0.0);

        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM dd");
        List<String> dates = results.stream()
                .map(r -> r.getPracticeDate().format(formatter))
                .collect(Collectors.toList());

        List<Double> accuracies = results.stream()
                .map(AccentPracticeResult::getAccuracy)
                .collect(Collectors.toList());

        response.put("totalPractices", results.size());
        response.put("averageAccuracy", averageAccuracy);
        response.put("bestScore", bestScore);
        response.put("dates", dates);
        response.put("accuracies", accuracies);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/generate-phrase")
    public ResponseEntity<Map<String, String>> generatePhrase(@RequestBody Map<String, String> request) {
        try {
            String difficulty = request.get("difficulty");
            String prompt = String.format(
                "Generate a natural English practice phrase for %s level. " +
                "Response format must be valid JSON with these fields: " +
                "text (the practice phrase), " +
                "focus (brief description of pronunciation focus), " +
                "tips (specific pronunciation tips). " +
                "The phrase should be natural, conversational, and appropriate for the difficulty level. " +
                "Remove ALL punctuation including apostrophes. " +  // Updated instruction
                "%s level guidelines: " +
                "simple: basic greetings and everyday phrases, " +
                "moderate: common expressions and short sentences, " +
                "high: complex vocabulary and professional phrases.",
                difficulty,
                difficulty
            );

            String response = openAIService.generateResponse(prompt);
            return ResponseEntity.ok(Map.of("response", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}

class PracticePhrase {
    private String text;
    private String focus;

    public PracticePhrase(String text, String focus) {
        this.text = text;
        this.focus = focus;
    }

    public String getText() {
        return text;
    }

    public String getFocus() {
        return focus;
    }
}

class AccentCheckRequest {
    private String targetPhrase;
    private String spokenText;

    public String getTargetPhrase() {
        return targetPhrase;
    }

    public void setTargetPhrase(String targetPhrase) {
        this.targetPhrase = targetPhrase;
    }

    public String getSpokenText() {
        return spokenText;
    }

    public void setSpokenText(String spokenText) {
        this.spokenText = spokenText;
    }
} 