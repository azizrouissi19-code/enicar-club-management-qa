package com.example.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.BatchSize;
import java.util.List;

@Entity
@Table(name = "clubs")
@Data
public class Club {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String description;
    
    private Long presidentId;

    // ANO-20 : membres chargés par lots (une requête pour tous les clubs au lieu d'une requête par club)
    @ElementCollection
    @BatchSize(size = 100)
    private List<Long> members;
}
