package com.englishlearning.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "practiced_phrases")
public class PracticedPhrase {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(columnDefinition = "TEXT")
    private String targetPhrase;

    @Column(columnDefinition = "TEXT")
    private String spokenPhrase;

    private int accuracy;
    private String difficulty;
    private LocalDateTime practiceDate;

    // Constructor
    public PracticedPhrase() {
        this.practiceDate = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTargetPhrase() {
        return targetPhrase;
    }

    public void setTargetPhrase(String targetPhrase) {
        this.targetPhrase = targetPhrase;
    }

    public String getSpokenPhrase() {
        return spokenPhrase;
    }

    public void setSpokenPhrase(String spokenPhrase) {
        this.spokenPhrase = spokenPhrase;
    }

    public int getAccuracy() {
        return accuracy;
    }

    public void setAccuracy(int accuracy) {
        this.accuracy = accuracy;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(String difficulty) {
        this.difficulty = difficulty;
    }

    public LocalDateTime getPracticeDate() {
        return practiceDate;
    }

    public void setPracticeDate(LocalDateTime practiceDate) {
        this.practiceDate = practiceDate;
    }
} 