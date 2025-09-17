package com.englishlearning.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "progress")
public class Progress {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String sessionType; // 'ACCENT', 'GRAMMAR', 'CHAT'
    private int accuracy;
    private int practiceTimeSeconds;
    private String difficulty;
    private LocalDateTime practiceDate;

    // Constructor
    public Progress() {
        this.practiceDate = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getSessionType() {
        return sessionType;
    }

    public void setSessionType(String sessionType) {
        this.sessionType = sessionType;
    }

    public int getAccuracy() {
        return accuracy;
    }

    public void setAccuracy(int accuracy) {
        this.accuracy = accuracy;
    }

    public int getPracticeTimeSeconds() {
        return practiceTimeSeconds;
    }

    public void setPracticeTimeSeconds(int practiceTimeSeconds) {
        this.practiceTimeSeconds = practiceTimeSeconds;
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