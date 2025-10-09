import React, { useState } from 'react';
import { AlertCircle, Search, MapPin, Users, Clock, TrendingUp, ChevronDown, ChevronUp } from 'lucide-react';

// Simulated results data structure (replace with your actual data)
const sampleResults = {
  iterations: 10000,
  duration: 250,
  timestamp: new Date().toISOString(),
  caseData: {
    victim: {
      name: 'Jeremy Bright',
      age: 14,
      lastSeen: '1986',
      risks: ['minor']
    },
    timeline: [
      { date: 'June 14, 1986', event: 'Last seen riding bicycle near coast', confidence: 'extracted' }
    ],
    locations: [
      { name: 'Port Orford, OR', relevance: 5 },
      { name: 'Oregon Coast', relevance: 3 }
    ],
    people: [
      { name: 'Family Member', role: 'Parent' }
    ],
    evidence: [],
    investigativeGaps: [
      { type: 'critical', gap: 'Time of disappearance not established', impact: 'Cannot analyze temporal patterns' },
      { type: 'high', gap: 'No witnesses identified', impact: 'Limited investigative leads' }
    ]
  },
  hypotheses: [
    {
      theory: 'Accident/Misadventure',
      confidence: 68,
      dataQuality: 75,
      certaintyLevel: 'MODERATE',
      supporting: [
        'Proximity to natural hazards (coastal area)',
        'Age consistent with risk-taking behavior',
        'No evidence of foul play'
      ],
      contradicting: [
        'No body recovered after extensive search'
      ],
      nextSteps: [
        'Search bodies of water with dive teams',
        'Use K9 units in wooded/wilderness areas',
        'Check abandoned wells, mines, structures',
        'Review topographical maps for hazards'
      ],
      searchFocus: 'Natural hazards, water features, dense vegetation, steep terrain'
    },
    {
      theory: 'Voluntary Departure (Runaway)',
      confidence: 45,
      dataQuality: 75,
      certaintyLevel: 'LOW',
      supporting: [
        'Age 14 is common runaway demographic',
        'No signs of struggle'
      ],
      contradicting: [
        'No history of running away',
        'Remote location less accessible for runaway'
      ],
      nextSteps: [
        'Check bus/train stations within 100-mile radius',
        'Interview school friends about plans',
        'Review phone records if available'
      ],
      searchFocus: 'Urban areas, transportation hubs'
    },
    {
      theory: 'Stranger Abduction',
      confidence: 35,
      dataQuality: 75,
      certaintyLevel: 'LOW',
      supporting: [
        'Isolated location increases risk',
        'No behavioral changes suggesting planning'
      ],
      contradicting: [
        'No evidence of struggle',
        'Low population density in area'
      ],
      nextSteps: [
        'Review registered sex offenders in area',
        'Check for similar cases in region',
        'Canvas for suspicious vehicles'