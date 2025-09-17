package com.englishlearning.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "accent_practice_results")
public class AccentPracticeResult {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(columnDefinition = "TEXT")
    private String targetText;
    
    @Column(columnDefinition = "TEXT")
    private String spokenText;
    
    private double accuracy;
    
    @Column(columnDefinition = "TEXT")
    private String feedback;
    
    private LocalDateTime practiceDate;
    
    // Constructor
    public AccentPracticeResult() {
        this.practiceDate = LocalDateTime.now();
    }
    
    // Getters and Setters
    public Long getId() {
        return id;
    }
    
    public void setId(Long id) {
        this.id = id;
    }
    
    public String getTargetText() {
        return targetText;
    }
    
    public void setTargetText(String targetText) {
        this.targetText = targetText;
    }
    
    public String getSpokenText() {
        return spokenText;
    }
    
    public void setSpokenText(String spokenText) {
        this.spokenText = spokenText;
    }
    
    public double getAccuracy() {
        return accuracy;
    }
    
    public void setAccuracy(double accuracy) {
        this.accuracy = accuracy;
    }
    
    public String getFeedback() {
        return feedback;
    }
    
    public void setFeedback(String feedback) {
        this.feedback = feedback;
    }
    
    public LocalDateTime getPracticeDate() {
        return practiceDate;
    }
    
    public void setPracticeDate(LocalDateTime practiceDate) {
        this.practiceDate = practiceDate;
    }
} 