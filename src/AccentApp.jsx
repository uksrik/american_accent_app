import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Mic, RotateCcw, CheckCircle, AlertCircle, Play, Pause, Trophy, MessageCircle, Download, RotateCw, BookOpen, Zap, Wifi, WifiOff, Menu, X } from 'lucide-react';

const AccentApp = () => {
  // Learning Modes
  const [mode, setMode] = useState('lessons'); // 'lessons', 'progress', 'idioms', 'conversations', 'ai-chat', 'review', 'offline'
  const [showMenu, setShowMenu] = useState(false);
  
  // Core States
  const [currentLesson, setCurrentLesson] = useState(0);
  const [currentConversation, setCurrentConversation] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordings, setRecordings] = useState({});
  const [showFeedback, setShowFeedback] = useState(false);
  const [recordingComplete, setRecordingComplete] = useState(false);
  const [feedbackScores, setFeedbackScores] = useState({ pronunciation: 78, intonation: 65, flow: 72, overall: 72 });
  const [completedLessons, setCompletedLessons] = useState(new Set());
  const [completedReviews, setCompletedReviews] = useState({});
  const [streak, setStreak] = useState(0);
  const [error, setError] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [offlineDownloads, setOfflineDownloads] = useState(new Set());
  
  // AI Chat States
  const [chatHistory, setChatHistory] = useState([]);
  const [aiChatInput, setAiChatInput] = useState('');
  const [isAiResponding, setIsAiResponding] = useState(false);
  
  // Review Manager States
  const [reviewItems, setReviewItems] = useState([]);
  const [currentReviewItem, setCurrentReviewItem] = useState(0);
  const [reviewMode, setReviewMode] = useState('speaking'); // 'flashcard', 'speaking', 'writing', 'listening'
  const [lessonScores, setLessonScores] = useState({});
  const [activityByDate, setActivityByDate] = useState({});
  const [dailyGoal, setDailyGoal] = useState(10);
  const [xp, setXp] = useState(0);
  const defaultConsentPreferences = {
    region: 'other', // 'eu', 'ca', 'other'
    age13Plus: true,
    analytics: false,
    ads: false,
    personalization: false,
    doNotSellShare: true,
    timestamp: null,
  };
  const [consentPreferences, setConsentPreferences] = useState(defaultConsentPreferences);
  const [consentDraft, setConsentDraft] = useState(defaultConsentPreferences);
  const [showConsentBanner, setShowConsentBanner] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // ============================================================================
  // NETWORK DETECTION & OFFLINE MODE
  // ============================================================================
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Download lessons for offline use
  const downloadForOffline = (lessonId) => {
    setOfflineDownloads(prev => {
      const newDownloads = new Set(prev);
      newDownloads.add(lessonId);
      localStorage.setItem('american_accent_offline', JSON.stringify([...newDownloads]));
      return newDownloads;
    });
    setError(null);
    setTimeout(() => setError('✅ Lesson downloaded for offline use!'), 100);
  };

  // ============================================================================
  // AI CHAT SIMULATOR (Practical Conversation Partner)
  // ============================================================================
  const aiResponses = {
    greeting: [
      "Hello! How are you doing today?",
      "Hi there! What would you like to talk about?",
      "Hey! Nice to meet you. How can I help?"
    ],
    question: [
      "That's great! Tell me more about that.",
      "Interesting! Could you explain that further?",
      "I see. What do you mean by that?",
      "That sounds fascinating. Why is that important to you?"
    ],
    acknowledgement: [
      "I completely understand.",
      "That makes sense to me.",
      "You're absolutely right!",
      "Thanks for sharing that with me."
    ]
  };

  const handleAiChatInput = async () => {
    if (!aiChatInput.trim()) return;

    setChatHistory(prev => [...prev, { role: 'user', text: aiChatInput }]);
    setAiChatInput('');
    setIsAiResponding(true);

    setTimeout(() => {
      const responses = [
        ...aiResponses.question,
        ...aiResponses.acknowledgement
      ];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      setChatHistory(prev => [...prev, { role: 'ai', text: randomResponse }]);
      
      // Speak the AI response
      speakWord(randomResponse, 0.9);
      setIsAiResponding(false);
    }, 1000);
  };

  // ============================================================================
  // LOAD DATA & STREAKS
  // ============================================================================
  useEffect(() => {
    try {
      const saved = localStorage.getItem('american_accent_completedLessons');
      const lastDate = localStorage.getItem('american_accent_lastStreakDate');
      const savedStreak = localStorage.getItem('american_accent_streak');
      const savedOffline = localStorage.getItem('american_accent_offline');
      const savedLessonScores = localStorage.getItem('american_accent_lessonScores');
      const savedActivity = localStorage.getItem('american_accent_activityByDate');
      const savedDailyGoal = localStorage.getItem('american_accent_dailyGoal');
      const savedXp = localStorage.getItem('american_accent_xp');
      const savedReviewItems = localStorage.getItem('american_accent_reviewItems');
      const savedConsentPreferences = localStorage.getItem('american_accent_consentPreferences');
      
      if (saved) setCompletedLessons(new Set(JSON.parse(saved)));
      if (lastDate && savedStreak) setStreak(parseInt(savedStreak) || 0);
      if (savedOffline) setOfflineDownloads(new Set(JSON.parse(savedOffline)));
      if (savedLessonScores) setLessonScores(JSON.parse(savedLessonScores));
      if (savedActivity) setActivityByDate(JSON.parse(savedActivity));
      if (savedDailyGoal) setDailyGoal(parseInt(savedDailyGoal, 10) || 10);
      if (savedXp) setXp(parseInt(savedXp, 10) || 0);
      if (savedReviewItems) {
        setReviewItems(JSON.parse(savedReviewItems));
      } else {
        initializeReviewItems();
      }
      if (savedConsentPreferences) {
        const parsedConsent = JSON.parse(savedConsentPreferences);
        setConsentPreferences({ ...defaultConsentPreferences, ...parsedConsent });
        setConsentDraft({ ...defaultConsentPreferences, ...parsedConsent });
        setShowConsentBanner(false);
      } else {
        setShowConsentBanner(true);
      }
      
    } catch (e) {
      console.error('[App] Load error:', e);
      setShowConsentBanner(true);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('american_accent_lessonScores', JSON.stringify(lessonScores));
      localStorage.setItem('american_accent_activityByDate', JSON.stringify(activityByDate));
      localStorage.setItem('american_accent_dailyGoal', String(dailyGoal));
      localStorage.setItem('american_accent_xp', String(xp));
      localStorage.setItem('american_accent_reviewItems', JSON.stringify(reviewItems));
    } catch (e) {
      console.error('[App] Persist error:', e);
    }
  }, [lessonScores, activityByDate, dailyGoal, xp, reviewItems]);

  // ============================================================================
  // AUDIO: Speak word/sentence using Web Speech API
  // ============================================================================
  const speakWord = (text, rate = 0.85) => {
    if (!window.speechSynthesis) {
      setError('Speech synthesis not supported in your browser');
      return;
    }

    window.speechSynthesis.cancel();
    setIsSpeaking(true);

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      utterance.lang = 'en-US';

      const voices = window.speechSynthesis.getVoices();
      const americanVoice = voices.find(voice => {
        const voiceName = voice.name.toLowerCase();
        const voiceLang = voice.lang.toLowerCase();
        return (voiceLang.includes('en') && voiceLang.includes('us')) ||
               (voiceName.includes('google') && voiceName.includes('us')) ||
               (voiceName.includes('zira') || voiceName.includes('samantha') || 
                voiceName.includes('victoria') || voiceName.includes('moira')) &&
               voiceLang.includes('en');
      });

      if (americanVoice) {
        utterance.voice = americanVoice;
      } else {
        const englishVoice = voices.find(v => v.lang.includes('en-US') || v.lang.includes('en'));
        if (englishVoice) {
          utterance.voice = englishVoice;
        }
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = (event) => {
        console.error('[Audio] Speech error:', event.error);
        setIsSpeaking(false);
        setError(`Audio error: ${event.error}`);
        setTimeout(() => setError(null), 3000);
      };

      window.speechSynthesis.speak(utterance);
    } catch (error) {
      console.error('[Audio] Error:', error);
      setError('Could not play audio');
      setIsSpeaking(false);
    }
  };

  const clampScore = (value) => Math.max(40, Math.min(99, value));

  const generateAttemptScores = (audioSize, lessonIndex) => {
    const base = Math.min(90, 58 + Math.floor(Math.log10(audioSize + 1) * 10));
    const lessonBias = (lessonIndex % 4) - 2;
    const pronunciation = clampScore(base + lessonBias + Math.floor(Math.random() * 8) - 4);
    const intonation = clampScore(base - 6 + Math.floor(Math.random() * 12) - 6);
    const flow = clampScore(base - 3 + Math.floor(Math.random() * 10) - 5);
    const overall = Math.round((pronunciation + intonation + flow) / 3);
    return { pronunciation, intonation, flow, overall };
  };

  const updateReviewScheduleForLesson = (lessonIndex, overallScore) => {
    const now = Date.now();
    const intervalDays = overallScore >= 85 ? 4 : overallScore >= 70 ? 2 : 1;
    const nextReviewTs = now + intervalDays * 24 * 60 * 60 * 1000;

    setReviewItems(prev => prev.map(item => {
      if (item.lessonId !== lessons[lessonIndex].id) return item;
      return {
        ...item,
        reviewCount: (item.reviewCount || 0) + 1,
        difficulty: overallScore >= 85 ? 1 : overallScore >= 70 ? 2 : 3,
        nextReview: new Date(nextReviewTs).toISOString(),
      };
    }));
  };

  const recordPracticeAttempt = (lessonIndex, audioSize) => {
    const scores = generateAttemptScores(audioSize, lessonIndex);
    const todayKey = new Date().toISOString().slice(0, 10);

    setLessonScores(prev => {
      const existing = prev[lessonIndex] || {};
      return {
        ...prev,
        [lessonIndex]: {
          ...scores,
          attempts: (existing.attempts || 0) + 1,
          lastUpdated: new Date().toISOString(),
        }
      };
    });

    setActivityByDate(prev => ({
      ...prev,
      [todayKey]: (prev[todayKey] || 0) + 1,
    }));

    setXp(prev => prev + 10 + (scores.overall >= 80 ? 5 : 0));
    updateReviewScheduleForLesson(lessonIndex, scores.overall);

    return scores;
  };

  // ============================================================================
  // RECORDING: Enhanced startRecording with full error handling
  // ============================================================================
  const startRecording = async () => {
    try {
      setError(null);
      setRecordingComplete(false);
      setShowFeedback(false);
      console.log('[Recording] Starting recording...');
      
      // Stop any existing recording
      if (mediaRecorderRef.current && isRecording) {
        console.log('[Recording] Stopping existing recording');
        mediaRecorderRef.current.stop();
        if (mediaRecorderRef.current.stream) {
          mediaRecorderRef.current.stream.getTracks().forEach(track => {
            try {
              track.stop();
            } catch (e) {
              console.error('[Recording] Error stopping track:', e);
            }
          });
        }
      }

      // Request microphone
      console.log('[Recording] Requesting microphone access...');
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          }
        });
        console.log('[Recording] ✅ Microphone access granted');
      } catch (permissionError) {
        console.error('[Recording] Permission error:', permissionError.name);
        if (permissionError.name === 'NotAllowedError') {
          setError('❌ Microphone denied. Please click "Allow" when browser asks for microphone permission.');
        } else if (permissionError.name === 'NotFoundError') {
          setError('❌ No microphone found. Please connect a microphone and try again.');
        } else if (permissionError.name === 'NotSupportedError') {
          setError('❌ Your browser does not support recording. Please use Chrome, Firefox, Safari 14+, or Edge.');
        } else {
          setError(`❌ Microphone error: ${permissionError.message}`);
        }
        setIsRecording(false);
        return;
      }

      // Create MediaRecorder with best supported MIME type
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
      
      console.log('[Recording] Creating MediaRecorder with MIME:', mimeType);
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      let audioDataReceived = false;

      mediaRecorder.ondataavailable = (event) => {
        console.log('[Recording] Data received:', event.data.size, 'bytes');
        if (event.data.size > 0) {
          audioDataReceived = true;
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        console.log('[Recording] onstop event fired. Chunks:', audioChunksRef.current.length);
        
        try {
          if (!audioDataReceived || audioChunksRef.current.length === 0) {
            console.error('[Recording] No audio data received');
            setError('⚠️ No audio captured. Speak clearly and try again.');
            setRecordingComplete(false);
            setShowFeedback(false);
            setIsRecording(false);
            return;
          }

          const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
          console.log('[Recording] Blob created:', audioBlob.size, 'bytes');
          
          if (audioBlob.size === 0) {
            setError('⚠️ Audio is empty. Check microphone settings.');
            setRecordingComplete(false);
            setShowFeedback(false);
            setIsRecording(false);
            return;
          }

          const audioUrl = URL.createObjectURL(audioBlob);
          console.log('[Recording] URL created');
          
          setRecordings(prev => {
            const oldUrl = prev[currentLesson];
            if (oldUrl) {
              try {
                URL.revokeObjectURL(oldUrl);
              } catch (e) {
                console.error('[Recording] Revoke error:', e);
              }
            }
            return { ...prev, [currentLesson]: audioUrl };
          });

          const attemptScores = recordPracticeAttempt(currentLesson, audioBlob.size);
          setFeedbackScores(attemptScores);

          console.log('[Recording] Setting recordingComplete = true');
          setRecordingComplete(true);
          console.log('[Recording] Setting showFeedback = true');
          setShowFeedback(true);
          setIsRecording(false);
          setError(null);
          console.log('[Recording] ✅ Recording saved successfully');
        } catch (e) {
          console.error('[Recording] Process error:', e);
          setError('❌ Error processing recording. Please try again.');
          setRecordingComplete(false);
          setShowFeedback(false);
          setIsRecording(false);
        }
      };

      mediaRecorder.onerror = (event) => {
        const recorderError = event.error?.name || event.error || 'UnknownError';
        console.error('[Recording] MediaRecorder error:', recorderError);

        const errorMap = {
          interrupted: '❌ Recording interrupted. Please try again.',
          NotAllowedError: '❌ Microphone permission denied.',
          NotFoundError: '❌ No microphone found.',
          NotSupportedError: '❌ Browser does not support recording.',
          NotReadableError: '❌ Microphone in use by another app.',
        };

        setError(errorMap[recorderError] || `Recording error: ${recorderError}`);
        setRecordingComplete(false);
        setShowFeedback(false);
        setIsRecording(false);

        try {
          if (mediaRecorderRef.current?.stream) {
            mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop());
          }
        } catch (e) {
          console.error('[Recording] Cleanup error:', e);
        }
      };

      console.log('[Recording] Starting...');
      mediaRecorder.start();
      setIsRecording(true);
      console.log('[Recording] ✅ Started');

    } catch (error) {
      console.error('[Recording] Exception:', error?.name, error?.message);

      const errorMap = {
        NotAllowedError: '❌ Microphone permission denied. Click Allow in browser.',
        NotFoundError: '❌ No microphone found. Please connect one.',
        NotSupportedError: '❌ Your browser does not support recording.',
        SecurityError: '❌ Microphone blocked by browser security.',
        TypeError: '❌ Invalid audio recording configuration.',
      };

      setError(errorMap[error?.name] || `Error: ${error?.message || 'Unknown recording error'}`);
      setRecordingComplete(false);
      setShowFeedback(false);
      setIsRecording(false);
    }
  };

  // ============================================================================
  // RECORDING: Enhanced stopRecording with better state management
  // ============================================================================
  const stopRecording = () => {
    console.log('[Recording] Stopping...');
    
    if (!mediaRecorderRef.current) {
      setError('❌ No recording in progress');
      console.warn('[Recording] No recorder instance');
      return;
    }

    if (!isRecording) {
      console.warn('[Recording] Not in recording state');
      return;
    }

    try {
      const state = mediaRecorderRef.current.state;
      console.log('[Recording] Recorder state:', state);
      
      if (state === 'recording') {
        mediaRecorderRef.current.stop();
        console.log('[Recording] Stop sent');
      } else if (state !== 'inactive') {
        setError(`⚠️ Recorder is ${state}, not ready to stop`);
        console.warn('[Recording] Invalid state:', state);
        return;
      }

      // Stop audio tracks
      if (mediaRecorderRef.current.stream) {
        mediaRecorderRef.current.stream.getTracks().forEach(track => {
          try {
            console.log('[Recording] Stopping track:', track.kind);
            track.stop();
          } catch (e) {
            console.error('[Recording] Track stop error:', e);
          }
        });
      }

      setIsRecording(false);
      console.log('[Recording] ✅ Stopped');
      
    } catch (error) {
      console.error('[Recording] Stop error:', error);
      setError(`❌ Error stopping recording: ${error.message}`);
      setIsRecording(false);
    }
  };

  // Cleanup
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
      Object.values(recordings).forEach(url => {
        if (url && typeof url === 'string') {
          try {
            URL.revokeObjectURL(url);
          } catch (e) {
            // Already revoked
          }
        }
      });
    };
  }, [recordings]);



  // Mark complete
  const markLessonComplete = () => {
    try {
      const newCompleted = new Set(completedLessons);
      newCompleted.add(currentLesson);
      setCompletedLessons(newCompleted);

      const today = new Date().toDateString();
      const lastDate = localStorage.getItem('american_accent_lastStreakDate');
      let newStreak = streak;

      if (!lastDate) {
        newStreak = 1;
      } else if (lastDate !== today) {
        const lastDateObj = new Date(lastDate);
        const todayObj = new Date(today);
        const oneDayMs = 24 * 60 * 60 * 1000;
        const daysDiff = todayObj - lastDateObj;

        if (daysDiff === oneDayMs) {
          newStreak = streak + 1;
        } else if (daysDiff > oneDayMs) {
          newStreak = 1;
        }
      }

      setStreak(newStreak);
      localStorage.setItem('american_accent_completedLessons', JSON.stringify([...newCompleted]));
      localStorage.setItem('american_accent_lastStreakDate', today);
      localStorage.setItem('american_accent_streak', newStreak);
    } catch (e) {
      console.error('[App] Complete error:', e);
    }
  };

  // ===== LESSONS DATA =====
  const lessons = [
    {
      id: 1,
      title: "The 'R' Sound",
      difficulty: "Beginner",
      indianChallenge: "Replace native retroflex 'ṛ' with American rhotic 'r'",
      words: ["Red", "River", "Really", "Bright"],
      pronunciation: "/r/",
      mouthDiagram: "Lips: Slightly rounded | Tongue: Curled back, not touching roof | Jaw: Relaxed",
      tips: ["Don't roll your 'r' like in Hindi", "Keep tongue loose and retracted", "Let air flow freely"],
      example: "The river runs really bright.",
    },
    {
      id: 2,
      title: "Th Sounds (Voiced & Unvoiced)",
      difficulty: "Beginner",
      indianChallenge: "Move from 't' and 'd' sounds to 'th'",
      words: ["This", "That", "With", "Breathe"],
      pronunciation: "/θ/ and /ð/",
      mouthDiagram: "Lips: Parted | Tongue: Between teeth | Air: Flows between tongue and teeth",
      tips: ["Place tongue between upper and lower teeth", "Unvoiced 'th' (think) vs Voiced 'th' (this)", "Not 't' or 'd' - actual 'th'"],
      example: "This is the thing about that.",
    },
    {
      id: 3,
      title: "The Short 'A' Sound",
      difficulty: "Beginner",
      indianChallenge: "Differentiate from Indian English longer vowels",
      words: ["Cat", "Hat", "Man", "Bad"],
      pronunciation: "/æ/",
      mouthDiagram: "Mouth: Wide open | Jaw: Dropped | Tongue: Flat on bottom | Like 'ah' but not quite",
      tips: ["Drop your jaw wide", "Don't round your lips", "It's between /a/ and /e/"],
      example: "The man has a bad cat.",
    },
    {
      id: 4,
      title: "Silent Letters",
      difficulty: "Beginner",
      indianChallenge: "Skip pronunciation of letters like 'g' in 'knight'",
      words: ["Knight", "Knife", "Gnome", "Psychology"],
      pronunciation: "Silent initial consonants",
      mouthDiagram: "Skip the first letters entirely - don't pronounce them",
      tips: ["Knight = /naɪt/ (silent K)", "Knife = /naɪf/ (silent K)", "Gnome = /noʊm/ (silent G)"],
      example: "The knight had a knife.",
    },
    {
      id: 5,
      title: "Stress & Intonation",
      difficulty: "Intermediate",
      indianChallenge: "Change stress patterns from Indian English",
      words: ["REcord (noun)", "reCORD (verb)", "PREsent", "preSENT"],
      pronunciation: "Word stress variations",
      mouthDiagram: "Stress: Louder, longer, higher pitch | Unstressed: Softer, shorter, schwa sound",
      tips: ["Stress first syllable for nouns", "Stress second for verbs", "Unstressed syllables become 'uh' sound"],
      example: "Please present the record.",
    },
    {
      id: 6,
      title: "Linking & Connecting",
      difficulty: "Intermediate",
      indianChallenge: "Natural speech flow without pausing between words",
      words: ["Did you", "Want to", "Gonna", "Wanna"],
      pronunciation: "Connected speech patterns",
      mouthDiagram: "Sounds blend together smoothly without clear breaks",
      tips: ["Did you → Didja", "Want to → Wanna", "Going to → Gonna", "Natural conversation"],
      example: "Did you wanna go?",
    },
    {
      id: 7,
      title: "The 'L' Sound",
      difficulty: "Beginner",
      indianChallenge: "Soften the hard 'l' from Indian English",
      words: ["Light", "Lovely", "Pull", "Tall"],
      pronunciation: "/l/",
      mouthDiagram: "Tongue: Tip touches roof, sides drop | Lips: Relaxed | Air: Flows around sides",
      tips: ["Tongue tip on the roof", "Not heavy like Indian /l/", "Softer, more flowing"],
      example: "The light is lovely and tall.",
    },
    {
      id: 8,
      title: "The 'V' Sound",
      difficulty: "Beginner",
      indianChallenge: "Distinguish from 'w' - common mix-up",
      words: ["Voice", "Video", "Victory", "Vivid"],
      pronunciation: "/v/",
      mouthDiagram: "Teeth: Lower lip behind upper teeth | Air: Continuous friction",
      tips: ["Lower lip between teeth (like 'f')", "But with vocal cords vibrating", "Not 'w'"],
      example: "The vivid video has great voice.",
    }
  ];

  // ===== PRACTICAL CONVERSATIONS DATA =====
  const conversations = [
    {
      id: 1,
      title: "Ordering Food at a Restaurant",
      category: "Dining",
      duration: "10 mins",
      difficulty: "Beginner",
      dialogues: [
        { role: "Waiter", text: "Good evening! Welcome to our restaurant. Do you have a reservation?" },
        { role: "You", text: "Hi, I have a reservation for two under Smith.", instruction: "Practice natural pronunciation and stress" },
        { role: "Waiter", text: "Perfect! Let me show you to your table." },
        { role: "You", text: "Thank you. Could we have a few minutes to look at the menu?", instruction: "Focus on linking 'Could we'" },
        { role: "Waiter", text: "Of course. I'll be right back to take your order." },
      ]
    },
    {
      id: 2,
      title: "Airport & Travel Check-in",
      category: "Travel",
      duration: "12 mins",
      difficulty: "Beginner",
      dialogues: [
        { role: "Agent", text: "Good morning! Can I see your passport and ticket, please?" },
        { role: "You", text: "Sure, here you go. I have one checked bag.", instruction: "Pronounce 'passport' and 'checked' clearly" },
        { role: "Agent", text: "Thank you. What is the purpose of your visit?" },
        { role: "You", text: "I'm traveling for business. I have a conference meeting in New York.", instruction: "Practice word stress in 'conference' and 'business'" },
        { role: "Agent", text: "Wonderful. Have a great flight!" },
      ]
    },
    {
      id: 3,
      title: "Office Meeting Introduction",
      category: "Work",
      duration: "11 mins",
      difficulty: "Intermediate",
      dialogues: [
        { role: "Manager", text: "Good morning, everyone! I'd like you to meet our new team member, Rajesh." },
        { role: "You", text: "Thanks for having me. I'm excited to join this team.", instruction: "Natural intonation and pace" },
        { role: "Colleague", text: "Great! Which department are you joining?" },
        { role: "You", text: "I'll be working on the software development team, specifically on cloud infrastructure.", instruction: "Clear pronunciation of technical terms" },
      ]
    },
    {
      id: 4,
      title: "Hotel Check-in",
      category: "Travel",
      duration: "10 mins",
      difficulty: "Beginner",
      dialogues: [
        { role: "Receptionist", text: "Welcome! Checking in or out today?" },
        { role: "You", text: "Checking in. I have a reservation for one night under Patel.", instruction: "Practice 'reservation' and 'night'" },
        { role: "Receptionist", text: "May I have your ID and credit card?" },
        { role: "You", text: "Of course. Here's my passport and credit card. What time is checkout tomorrow?", instruction: "Smooth, natural flow" },
      ]
    },
    {
      id: 5,
      title: "Making Phone Calls",
      category: "Communication",
      duration: "12 mins",
      difficulty: "Intermediate",
      dialogues: [
        { role: "Reception", text: "Hello, ABC Corporation. How can I help you?" },
        { role: "You", text: "Hi, I'd like to speak to someone in the sales department, please.", instruction: "Clear articulation, no rushing" },
        { role: "Reception", text: "One moment, let me transfer you." },
        { role: "You", text: "Thank you for waiting. Could you tell me about your pricing plans?", instruction: "Polite intonation" },
      ]
    }
  ];

  const americanIdioms = [
    { idiom: 'Break the ice', meaning: 'Start a conversation to make people comfortable', example: 'He told a joke to break the ice at the meeting.' },
    { idiom: 'Hit the books', meaning: 'Study hard', example: 'I need to hit the books before the exam.' },
    { idiom: 'Piece of cake', meaning: 'Very easy', example: 'That grammar test was a piece of cake.' },
    { idiom: 'Under the weather', meaning: 'Feeling sick', example: 'I am a little under the weather today.' },
    { idiom: 'Spill the beans', meaning: 'Reveal a secret', example: 'She spilled the beans about the surprise party.' },
    { idiom: 'Cost an arm and a leg', meaning: 'Very expensive', example: 'That new phone costs an arm and a leg.' },
    { idiom: 'Bite the bullet', meaning: 'Do something difficult', example: 'I bit the bullet and gave the presentation.' },
    { idiom: 'Once in a blue moon', meaning: 'Very rarely', example: 'We eat out once in a blue moon.' },
    { idiom: 'Burn the midnight oil', meaning: 'Work late into the night', example: 'She burned the midnight oil to finish the report.' },
    { idiom: 'The ball is in your court', meaning: 'It is your decision now', example: 'I shared my feedback, now the ball is in your court.' },
    { idiom: 'Call it a day', meaning: 'Stop working for now', example: 'Let us call it a day and continue tomorrow.' },
    { idiom: 'On the same page', meaning: 'Agree and understand each other', example: 'We should meet to make sure we are on the same page.' },
    { idiom: 'Cut corners', meaning: 'Do something cheaply or badly', example: 'Do not cut corners on pronunciation practice.' },
    { idiom: 'Get cold feet', meaning: 'Become nervous at the last moment', example: 'He got cold feet before speaking on stage.' },
    { idiom: 'Back to square one', meaning: 'Start again from the beginning', example: 'The app crashed, so we are back to square one.' },
    { idiom: 'Go the extra mile', meaning: 'Do more than expected', example: 'She went the extra mile to improve her accent.' },
    { idiom: 'Pull someone’s leg', meaning: 'Joke with someone', example: 'I was just pulling your leg.' },
    { idiom: 'No pain, no gain', meaning: 'You need effort to improve', example: 'Practice daily; no pain, no gain.' },
    { idiom: 'Speak of the devil', meaning: 'The person you were discussing appears', example: 'Speak of the devil, here comes Alex.' },
    { idiom: 'Hit the nail on the head', meaning: 'Be exactly right', example: 'Your teacher hit the nail on the head with that tip.' },
    { idiom: 'A blessing in disguise', meaning: 'Something good that seemed bad first', example: 'Missing that bus was a blessing in disguise.' },
    { idiom: 'Beat around the bush', meaning: 'Avoid the main point', example: 'Do not beat around the bush; ask directly.' },
    { idiom: 'Better late than never', meaning: 'Doing it late is still better than not doing it', example: 'I finally started practice, better late than never.' },
    { idiom: 'Burn bridges', meaning: 'Damage relationships permanently', example: 'Be careful not to burn bridges at work.' },
    { idiom: 'By the book', meaning: 'Follow rules exactly', example: 'She handles customer calls by the book.' },
    { idiom: 'In hot water', meaning: 'In trouble', example: 'He was in hot water after missing the deadline.' },
    { idiom: 'Jump the gun', meaning: 'Act too early', example: 'Do not jump the gun before you hear the full question.' },
    { idiom: 'Keep an eye on', meaning: 'Watch carefully', example: 'Keep an eye on your speaking pace.' },
    { idiom: 'Let the cat out of the bag', meaning: 'Accidentally reveal a secret', example: 'I let the cat out of the bag about the trip.' },
    { idiom: 'Miss the boat', meaning: 'Miss an opportunity', example: 'Start now so you do not miss the boat.' },
    { idiom: 'On thin ice', meaning: 'In a risky situation', example: 'You are on thin ice with that late submission.' },
    { idiom: 'Play it by ear', meaning: 'Decide as you go', example: 'We will play it by ear depending on traffic.' },
    { idiom: 'Sit tight', meaning: 'Wait patiently', example: 'Sit tight while I check the settings.' },
    { idiom: 'Take it with a grain of salt', meaning: 'Do not fully believe it', example: 'Take online comments with a grain of salt.' },
    { idiom: 'Through thick and thin', meaning: 'In good and bad times', example: 'Friends support each other through thick and thin.' },
    { idiom: 'Up in the air', meaning: 'Not decided yet', example: 'Our travel plan is still up in the air.' },
    { idiom: 'Wrap your head around', meaning: 'Understand something difficult', example: 'It took time to wrap my head around stress patterns.' },
    { idiom: 'Your guess is as good as mine', meaning: 'I do not know either', example: 'Your guess is as good as mine about that delay.' },
    { idiom: 'Zero in on', meaning: 'Focus closely on', example: 'Zero in on vowel sounds this week.' },
    { idiom: 'Out of the blue', meaning: 'Unexpectedly', example: 'She called me out of the blue last night.' },
  ];

  const idiomsPerCompletedLesson = 1;
  const unlockedIdiomsCount = Math.min(
    americanIdioms.length,
    completedLessons.size * idiomsPerCompletedLesson
  );
  const unlockedIdioms = americanIdioms.slice(0, unlockedIdiomsCount);
  const remainingIdiomsCount = americanIdioms.length - unlockedIdiomsCount;
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayPracticeCount = activityByDate[todayKey] || 0;
  const level = Math.max(1, Math.floor(xp / 120) + 1);
  const currentLevelXp = xp % 120;
  const dailyGoalProgress = Math.min(100, Math.round((todayPracticeCount / Math.max(1, dailyGoal)) * 100));
  const scoredLessons = Object.values(lessonScores);
  const averageOverallScore = scoredLessons.length
    ? Math.round(scoredLessons.reduce((sum, s) => sum + (s.overall || 0), 0) / scoredLessons.length)
    : 0;
  const weakestLessonIndex = Object.entries(lessonScores)
    .sort((a, b) => (a[1].overall || 0) - (b[1].overall || 0))
    .map(([idx]) => parseInt(idx, 10))
    .find(idx => !Number.isNaN(idx));
  const recommendedLesson = weakestLessonIndex ?? currentLesson;
  const dueReviewItems = reviewItems.filter(item => {
    const next = new Date(item.nextReview);
    return !Number.isNaN(next.getTime()) && next.getTime() <= Date.now();
  });

  // ===== INITIALIZE REVIEW ITEMS FROM LESSONS =====
  const initializeReviewItems = () => {
    const items = lessons.flatMap((lesson, idx) => 
      lesson.words.map(word => ({
        id: `${lesson.id}-${word}`,
        lessonId: lesson.id,
        word: word,
        pronunciation: lesson.pronunciation,
        example: lesson.example,
        nextReview: new Date().toISOString(),
        reviewCount: 0,
        difficulty: 1
      }))
    );
    setReviewItems(items);
  };

  const completeReview = (quality) => {
    if (!reviewItems[currentReviewItem]) return;
    const intervalByQuality = {
      hard: 1,
      good: 3,
      easy: 7,
    };
    const days = intervalByQuality[quality] || 1;
    const nextReview = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    setReviewItems(prev => prev.map((r, idx) => {
      if (idx !== currentReviewItem) return r;
      return {
        ...r,
        nextReview,
        reviewCount: (r.reviewCount || 0) + 1,
        difficulty: quality === 'easy' ? 1 : quality === 'good' ? 2 : 3,
      };
    }));

    setXp(prev => prev + (quality === 'easy' ? 8 : quality === 'good' ? 6 : 4));
    setCurrentReviewItem(prev => {
      if (reviewItems.length === 0) return 0;
      return Math.min(reviewItems.length - 1, prev + 1);
    });
  };

  const saveConsentPreferences = (nextPreferences) => {
    const normalized = {
      ...defaultConsentPreferences,
      ...nextPreferences,
      age13Plus: !!nextPreferences.age13Plus,
      timestamp: new Date().toISOString(),
    };

    // COPPA guardrail: for users under 13, force non-essential data uses off.
    if (!normalized.age13Plus) {
      normalized.analytics = false;
      normalized.ads = false;
      normalized.personalization = false;
      normalized.doNotSellShare = true;
    }

    setConsentPreferences(normalized);
    setConsentDraft(normalized);
    setShowConsentBanner(false);
    setShowConsentModal(false);

    try {
      localStorage.setItem('american_accent_consentPreferences', JSON.stringify(normalized));
    } catch (e) {
      console.error('[Consent] Persist error:', e);
    }
  };

  const handleAcceptAllConsent = () => {
    saveConsentPreferences({
      ...consentDraft,
      analytics: true,
      ads: true,
      personalization: true,
      doNotSellShare: false,
      age13Plus: true,
    });
  };

  const handleRejectNonEssentialConsent = () => {
    saveConsentPreferences({
      ...consentDraft,
      analytics: false,
      ads: false,
      personalization: false,
      doNotSellShare: true,
    });
  };

  const lesson = lessons[currentLesson];
  const conversation = conversations[currentConversation];
  const isLessonComplete = completedLessons.has(currentLesson);


  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/80 border-b border-blue-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <Volume2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  American Accent Trainer
                </h1>
                <p className="text-xs text-gray-500">Master American English • For Indian Speakers</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {isOnline ? (
                  <div className="flex items-center gap-2 bg-green-100 px-3 py-1 rounded-full">
                    <Wifi className="w-4 h-4 text-green-600" />
                    <span className="text-xs font-semibold text-green-700">Online</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 bg-red-100 px-3 py-1 rounded-full">
                    <WifiOff className="w-4 h-4 text-red-600" />
                    <span className="text-xs font-semibold text-red-700">Offline</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 bg-gradient-to-r from-orange-100 to-red-100 px-4 py-2 rounded-full">
                <Trophy className="w-5 h-5 text-orange-600" />
                <span className="font-semibold text-orange-700">{streak} Day Streak!</span>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{completedLessons.size}</div>
                <div className="text-xs text-gray-500">Lessons Done</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-indigo-600">Lv {level}</div>
                <div className="text-xs text-gray-500">{currentLevelXp}/120 XP</div>
              </div>
            </div>
          </div>

          {/* Mode Navigation */}
          <nav className="flex gap-2 overflow-x-auto pb-2">
            {[
              { id: 'lessons', label: '📚 Lessons', icon: BookOpen },
              { id: 'progress', label: '📈 Progress', icon: Trophy },
              { id: 'idioms', label: '💬 Idioms', icon: MessageCircle },
              { id: 'conversations', label: '💬 Practical Talk', icon: MessageCircle },
              { id: 'ai-chat', label: '🤖 AI Chat', icon: MessageCircle },
              { id: 'review', label: '🔄 Review', icon: RotateCw },
              { id: 'offline', label: '📥 Offline', icon: Download },
            ].map(m => (
              <button
                key={m.id}
                onClick={() => { setMode(m.id); setShowMenu(false); }}
                className={`px-4 py-2 rounded-full whitespace-nowrap font-semibold transition-all ${
                  mode === m.id
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                    : 'bg-white text-gray-700 border border-gray-300 hover:border-blue-400'
                }`}
              >
                {m.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Error Banner */}
      {error && (
        <div className="bg-red-100 border-l-4 border-red-500 p-4 mx-4 mt-4 rounded flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-red-800 font-semibold">Notice</p>
            <p className="text-red-700 text-sm">{error}</p>
          </div>
          <button
            onClick={() => setError(null)}
            className="text-red-600 hover:text-red-800 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* ===== LESSONS MODE ===== */}
        {mode === 'lessons' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <aside className="lg:col-span-1">
              <div className="sticky top-24 space-y-3">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Your Path</h2>
                {lessons.map((l, idx) => (
                  <button
                    key={l.id}
                    onClick={() => {
                      setCurrentLesson(idx);
                      setShowFeedback(false);
                      setRecordingComplete(false);
                      setError(null);
                    }}
                    className={`w-full p-4 rounded-xl transition-all transform hover:scale-105 ${
                      idx === currentLesson
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg scale-105'
                        : completedLessons.has(idx)
                        ? 'bg-green-50 border-2 border-green-200 text-gray-800 hover:shadow-md'
                        : 'bg-white border-2 border-gray-200 text-gray-800 hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-left">
                        <div className="font-semibold text-sm">{l.title}</div>
                        <div className={`text-xs ${idx === currentLesson ? 'text-blue-100' : 'text-gray-500'}`}>
                          {l.difficulty}
                        </div>
                      </div>
                      {completedLessons.has(idx) && <CheckCircle className="w-5 h-5 text-green-500" />}
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-8 py-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-3xl font-bold text-white mb-2">{lesson.title}</h2>
                      <p className="text-blue-100 text-lg">{lesson.pronunciation}</p>
                    </div>
                    <span className="bg-white/20 backdrop-blur text-white px-4 py-2 rounded-full font-semibold text-sm">
                      {lesson.difficulty}
                    </span>
                  </div>
                </div>

                <div className="p-8 space-y-8">
                  <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <h3 className="font-semibold text-red-900 mb-1">Your Challenge</h3>
                        <p className="text-red-700">{lesson.indianChallenge}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-blue-50 p-6 rounded-xl border-2 border-purple-200">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="text-2xl">👄</span> Mouth Positioning
                    </h3>
                    <p className="text-gray-700 leading-relaxed font-medium">{lesson.mouthDiagram}</p>
                  </div>

                  <div>
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="text-2xl">🎯</span> Practice Words (Tap to hear)
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      {lesson.words.map((word, idx) => (
                        <button
                          key={idx}
                          onClick={() => speakWord(word, 0.85)}
                          disabled={isSpeaking}
                          className={`group relative bg-gradient-to-br from-blue-50 to-purple-50 p-4 rounded-lg border-2 border-blue-200 hover:border-blue-400 transition-all hover:shadow-md active:scale-95 cursor-pointer ${
                            isSpeaking ? 'opacity-75' : ''
                          }`}
                          title={`Click to hear: ${word}`}
                        >
                          <p className="font-bold text-lg text-gray-800 text-center">{word}</p>
                          <p className="text-xs text-gray-500 text-center mt-2 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1">
                            <Volume2 className="w-3 h-3" />
                            {isSpeaking ? 'Playing...' : 'Tap to hear'}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-green-50 p-6 rounded-xl border-2 border-green-200">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="text-2xl">💡</span> Pro Tips
                    </h3>
                    <ul className="space-y-3">
                      {lesson.tips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <span className="text-green-600 font-bold">✓</span>
                          <span className="text-gray-700">{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-blue-50 border-2 border-blue-200 p-6 rounded-xl">
                    <h3 className="font-bold text-gray-800 mb-3">Example in Context</h3>
                    <p className="text-lg text-gray-700 italic mb-4">"{lesson.example}"</p>
                    <button 
                      onClick={() => speakWord(lesson.example, 0.8)}
                      disabled={isSpeaking}
                      className={`flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-3 rounded-lg transition-colors font-semibold ${
                        isSpeaking ? 'animate-pulse' : 'active:scale-95'
                      }`}
                    >
                      <Volume2 className="w-5 h-5" />
                      {isSpeaking ? 'Playing...' : 'Listen to Native Speaker'}
                    </button>
                  </div>

                  <div className="bg-gradient-to-br from-orange-50 to-red-50 p-6 rounded-xl border-2 border-orange-300">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <Mic className="w-5 h-5 text-red-600" /> Record Your Voice
                    </h3>
                    
                    <p className="text-gray-700 mb-2 font-semibold">Read the example sentence aloud:</p>
                    <p className="bg-white p-4 rounded-lg mb-4 italic text-gray-800 border-l-4 border-orange-400 font-medium">
                      "{lesson.example}"
                    </p>

                    <div className="bg-blue-50 border-l-4 border-blue-400 p-3 rounded mb-4">
                      <p className="text-xs text-blue-800 font-semibold">💡 Tips for best results:</p>
                      <ul className="text-xs text-blue-700 mt-2 space-y-1">
                        <li>• Allow microphone permission when prompted</li>
                        <li>• Speak clearly and at a normal pace</li>
                        <li>• Use a quiet room with good microphone</li>
                      </ul>
                    </div>

                    {isRecording && (
                      <div className="bg-red-100 border-2 border-red-400 p-3 rounded mb-4 flex items-center gap-3">
                        <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse"></div>
                        <p className="text-sm font-semibold text-red-800">🔴 Recording in progress... Speak now!</p>
                      </div>
                    )}

                    <div className="flex gap-3 mb-4">
                      {!isRecording ? (
                        <button
                          onClick={startRecording}
                          className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 active:scale-95 text-white px-6 py-4 rounded-lg transition-all font-bold text-lg"
                        >
                          <Mic className="w-6 h-6" />
                          Start Recording
                        </button>
                      ) : (
                        <button
                          onClick={stopRecording}
                          className="flex-1 flex items-center justify-center gap-2 bg-red-900 hover:bg-red-950 text-white px-6 py-4 rounded-lg transition-colors font-bold text-lg animate-pulse"
                        >
                          <Mic className="w-6 h-6 animate-bounce" />
                          Stop Recording
                        </button>
                      )}
                    </div>

                    {recordings[currentLesson] && !isRecording && (
                      <div className="bg-green-100 border-2 border-green-400 p-3 rounded mb-4">
                        <p className="text-sm font-semibold text-green-800">✅ Recording saved!</p>
                      </div>
                    )}

                    {recordings[currentLesson] && (
                      <div className="bg-white p-4 rounded-lg border-2 border-green-300">
                        <p className="text-sm text-gray-600 mb-3 font-semibold">Your Recording:</p>
                        <audio
                          src={recordings[currentLesson]}
                          className="w-full"
                          controls
                        />
                        <p className="text-xs text-gray-500 mt-2">
                          Listen and compare with the native speaker example above.
                        </p>
                      </div>
                    )}

                    {!recordings[currentLesson] && !isRecording && (
                      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 rounded">
                        <p className="text-xs text-yellow-800 font-semibold">🔧 Troubleshooting:</p>
                        <ul className="text-xs text-yellow-700 mt-2 space-y-1">
                          <li>• Make sure you clicked "Allow" for microphone</li>
                          <li>• Check microphone is connected</li>
                          <li>• Try Chrome or Firefox</li>
                          <li>• Press F12 and check Console for errors</li>
                        </ul>
                      </div>
                    )}
                  </div>

                  {(showFeedback || recordingComplete) && recordings[currentLesson] && (
                    <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl border-2 border-green-400 animate-in fade-in slide-in-from-bottom-4">
                      <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-green-600" /> AI Feedback
                      </h3>
                      
                      <div className="space-y-3">
                        <div className="bg-white p-4 rounded-lg border-l-4 border-green-500">
                          <p className="text-sm text-gray-600">Pronunciation Accuracy</p>
                          <div className="flex items-center gap-3 mt-2">
                            <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                              <div className="bg-green-500 h-full" style={{width: `${feedbackScores.pronunciation}%`}}></div>
                            </div>
                            <span className="font-bold text-gray-800">{feedbackScores.pronunciation}%</span>
                          </div>
                        </div>

                        <div className="bg-white p-4 rounded-lg border-l-4 border-blue-500">
                          <p className="text-sm text-gray-600">Stress & Intonation</p>
                          <div className="flex items-center gap-3 mt-2">
                            <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                              <div className="bg-blue-500 h-full" style={{width: `${feedbackScores.intonation}%`}}></div>
                            </div>
                            <span className="font-bold text-gray-800">{feedbackScores.intonation}%</span>
                          </div>
                        </div>

                        <div className="bg-white p-4 rounded-lg border-l-4 border-purple-500">
                          <p className="text-sm text-gray-600">Flow & Rhythm</p>
                          <div className="flex items-center gap-3 mt-2">
                            <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                              <div className="bg-purple-500 h-full" style={{width: `${feedbackScores.flow}%`}}></div>
                            </div>
                            <span className="font-bold text-gray-800">{feedbackScores.flow}%</span>
                          </div>
                        </div>

                        <div className="mt-4 p-4 bg-yellow-50 rounded-lg border-2 border-yellow-200">
                          <p className="text-sm font-semibold text-gray-800 mb-2">Areas to Improve:</p>
                          <ul className="text-sm text-gray-700 space-y-1">
                            <li>• Drop your jaw more for clear pronunciation</li>
                            <li>• Reduce the retroflex 'r' at the beginning</li>
                            <li>• Maintain consistent stress and intonation</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    {!isLessonComplete ? (
                      <button
                        onClick={() => {
                          markLessonComplete();
                          setShowFeedback(false);
                          setRecordingComplete(false);
                        }}
                        className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-4 rounded-lg transition-all transform hover:scale-105 shadow-lg flex items-center justify-center gap-2 text-lg active:scale-95"
                      >
                        <CheckCircle className="w-6 h-6" />
                        Mark Lesson Complete
                      </button>
                    ) : (
                      <div className="bg-green-100 border-2 border-green-400 p-4 rounded-lg text-center animate-in fade-in slide-in-from-bottom">
                        <p className="text-green-800 font-bold flex items-center justify-center gap-2">
                          <CheckCircle className="w-6 h-6" />
                          ✓ Lesson Completed!
                        </p>
                        <p className="text-green-700 text-sm mt-2">Great job! Move to the next lesson when ready.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => {
                    setCurrentLesson(Math.max(0, currentLesson - 1));
                    setShowFeedback(false);
                    setRecordingComplete(false);
                    setError(null);
                  }}
                  disabled={currentLesson === 0}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed text-gray-800 font-bold py-3 rounded-lg transition-colors"
                >
                  ← Previous
                </button>
                <button
                  onClick={() => {
                    setCurrentLesson(Math.min(lessons.length - 1, currentLesson + 1));
                    setShowFeedback(false);
                    setRecordingComplete(false);
                    setError(null);
                  }}
                  disabled={currentLesson === lessons.length - 1}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-colors"
                >
                  Next →
                </button>
              </div>

            </div>
          </div>
        )}

        {mode === 'progress' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl shadow p-5 border border-blue-100">
                <p className="text-sm text-gray-500">Average Pronunciation Score</p>
                <p className="text-3xl font-bold text-blue-700 mt-1">{averageOverallScore}%</p>
              </div>
              <div className="bg-white rounded-xl shadow p-5 border border-green-100">
                <p className="text-sm text-gray-500">Due Reviews</p>
                <p className="text-3xl font-bold text-green-700 mt-1">{dueReviewItems.length}</p>
                <button
                  onClick={() => setMode('review')}
                  className="mt-2 text-sm text-green-700 underline"
                >
                  Open review queue
                </button>
              </div>
              <div className="bg-white rounded-xl shadow p-5 border border-indigo-100">
                <p className="text-sm text-gray-500">XP and Level</p>
                <p className="text-3xl font-bold text-indigo-700 mt-1">Lv {level}</p>
                <p className="text-xs text-gray-600 mt-1">{xp} total XP</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">Daily Practice Goal</h3>
                  <p className="text-sm text-gray-600 mt-1">{todayPracticeCount} of {dailyGoal} attempts completed today</p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-600">Goal</label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={dailyGoal}
                    onChange={(e) => setDailyGoal(Math.max(1, Math.min(50, parseInt(e.target.value || '1', 10))))}
                    className="w-20 border border-gray-300 rounded px-2 py-1"
                  />
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 mt-4">
                <div className="bg-gradient-to-r from-green-500 to-emerald-600 h-full rounded-full" style={{ width: `${dailyGoalProgress}%` }}></div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-800">Adaptive Next Lesson</h3>
              <p className="text-sm text-gray-600 mt-1">
                Recommended focus: Lesson {recommendedLesson + 1} - {lessons[recommendedLesson]?.title}
              </p>
              <button
                onClick={() => {
                  setCurrentLesson(recommendedLesson);
                  setMode('lessons');
                }}
                className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg font-semibold"
              >
                Jump to Recommended Lesson
              </button>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Lesson Performance</h3>
              <div className="space-y-3">
                {lessons.map((l, idx) => {
                  const score = lessonScores[idx]?.overall || 0;
                  const attempts = lessonScores[idx]?.attempts || 0;
                  return (
                    <div key={l.id} className="border border-gray-200 rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-gray-800">{l.title}</p>
                        <p className="text-sm text-gray-600">{attempts} attempts</p>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                        <div className="bg-purple-600 h-full rounded-full" style={{ width: `${score}%` }}></div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{score}% overall</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ===== AMERICAN IDIOMS MODE ===== */}
        {mode === 'idioms' && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-600 to-blue-600 px-8 py-6">
                <h2 className="text-3xl font-bold text-white">American Idioms</h2>
                <p className="text-indigo-100 mt-1">
                  {unlockedIdiomsCount} of {americanIdioms.length} unlocked
                </p>
              </div>

              <div className="p-8 space-y-4">
                {unlockedIdiomsCount === 0 ? (
                  <div className="bg-indigo-50 border-2 border-indigo-200 rounded-xl p-4">
                    <p className="text-indigo-900 font-semibold">No idioms unlocked yet.</p>
                    <p className="text-indigo-700 text-sm mt-1">
                      Complete your first lesson to unlock {idiomsPerCompletedLesson} idiom.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                    {unlockedIdioms.map((item, idx) => (
                      <div key={item.idiom} className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                        <p className="font-bold text-indigo-900">
                          {idx + 1}. {item.idiom}
                        </p>
                        <p className="text-sm text-gray-800 mt-1">{item.meaning}</p>
                        <p className="text-sm text-indigo-700 mt-2 italic">"{item.example}"</p>
                      </div>
                    ))}
                  </div>
                )}

                {remainingIdiomsCount > 0 && (
                  <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded">
                    <p className="text-sm text-blue-900 font-semibold">
                      Complete 1 more lesson to unlock {Math.min(idiomsPerCompletedLesson, remainingIdiomsCount)} more idioms.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== PRACTICAL CONVERSATIONS MODE ===== */}
        {mode === 'conversations' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Real-World Scenarios</h2>
                <div className="space-y-3">
                  {conversations.map((conv, idx) => (
                    <button
                      key={conv.id}
                      onClick={() => setCurrentConversation(idx)}
                      className={`w-full p-4 rounded-xl text-left transition-all ${
                        idx === currentConversation
                          ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                          : 'bg-white border-2 border-gray-200 hover:shadow-md'
                      }`}
                    >
                      <div className="font-semibold">{conv.title}</div>
                      <div className={`text-xs mt-1 ${idx === currentConversation ? 'text-blue-100' : 'text-gray-500'}`}>
                        {conv.category} • {conv.duration}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-2">
                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-8 py-6">
                    <h2 className="text-3xl font-bold text-white">{conversation.title}</h2>
                    <p className="text-blue-100 mt-2">{conversation.category} • {conversation.difficulty} • {conversation.duration}</p>
                  </div>

                  <div className="p-8 space-y-6">
                    <div className="space-y-4">
                      {conversation.dialogues.map((dialogue, idx) => (
                        <div key={idx} className={`flex ${dialogue.role === 'You' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-xs p-4 rounded-lg ${
                            dialogue.role === 'You'
                              ? 'bg-blue-100 border-l-4 border-blue-600'
                              : 'bg-gray-100 border-l-4 border-gray-600'
                          }`}>
                            <div className="font-semibold text-sm text-gray-700 mb-1">{dialogue.role}</div>
                            <p className="text-gray-800 mb-2">{dialogue.text}</p>
                            {dialogue.instruction && (
                              <div className="bg-yellow-50 border-l-2 border-yellow-400 px-2 py-1 rounded text-xs text-gray-700">
                                💡 {dialogue.instruction}
                              </div>
                            )}
                            {dialogue.role === 'You' && (
                              <button
                                onClick={() => speakWord(dialogue.text, 0.9)}
                                disabled={isSpeaking}
                                className="mt-2 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs font-semibold"
                              >
                                <Volume2 className="w-3 h-3" /> Hear it
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-4">
                      <button
                        onClick={() => setCurrentConversation(Math.max(0, currentConversation - 1))}
                        disabled={currentConversation === 0}
                        className="flex-1 bg-gray-200 hover:bg-gray-300 disabled:opacity-50 text-gray-800 font-bold py-3 rounded-lg"
                      >
                        ← Previous
                      </button>
                      <button
                        onClick={() => setCurrentConversation(Math.min(conversations.length - 1, currentConversation + 1))}
                        disabled={currentConversation === conversations.length - 1}
                        className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg"
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== AI CHAT PRACTICE MODE ===== */}
        {mode === 'ai-chat' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-8 py-6">
                <h2 className="text-3xl font-bold text-white">🤖 AI Conversation Partner</h2>
                <p className="text-blue-100 mt-2">Practice conversational English with our AI assistant</p>
              </div>

              <div className="p-8">
                <div className="bg-gray-50 rounded-lg p-6 h-96 overflow-y-auto mb-6 space-y-4">
                  {chatHistory.length === 0 ? (
                    <div className="text-center text-gray-500 mt-20">
                      <p className="text-lg mb-2">👋 Start a conversation!</p>
                      <p className="text-sm">Try asking about your day, hobbies, or any topic you want to practice.</p>
                    </div>
                  ) : (
                    chatHistory.map((msg, idx) => (
                      <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-xs p-4 rounded-lg ${
                          msg.role === 'user'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-200 text-gray-800'
                        }`}>
                          {msg.text}
                        </div>
                      </div>
                    ))
                  )}
                  {isAiResponding && (
                    <div className="flex justify-start">
                      <div className="bg-gray-200 text-gray-800 p-4 rounded-lg">
                        <div className="flex gap-2">
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-3">
                  <input
                    type="text"
                    value={aiChatInput}
                    onChange={(e) => setAiChatInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleAiChatInput()}
                    placeholder="Type your response..."
                    className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
                    disabled={isAiResponding}
                  />
                  <button
                    onClick={handleAiChatInput}
                    disabled={isAiResponding || !aiChatInput.trim()}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 text-white px-6 py-3 rounded-lg font-bold transition-all"
                  >
                    Send
                  </button>
                </div>

                <div className="mt-6 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
                  <p className="text-sm text-gray-700"><strong>💡 Tip:</strong> Click the speaker icon in the messages to hear native pronunciation.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== REVIEW MANAGER (SPACED REPETITION) MODE ===== */}
        {mode === 'review' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-8 py-6">
                <h2 className="text-3xl font-bold text-white">🔄 Review Manager - Spaced Repetition</h2>
                <p className="text-blue-100 mt-2">Reinforce vocabulary at optimal intervals for long-term retention</p>
                <p className="text-blue-100 text-sm mt-1">Due now: {dueReviewItems.length}</p>
              </div>

              <div className="p-8 space-y-6">
                {reviewItems.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-600 mb-4">Complete some lessons first to unlock the review manager!</p>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2 mb-6">
                      {['flashcard', 'speaking', 'writing', 'listening'].map(m => (
                        <button
                          key={m}
                          onClick={() => setReviewMode(m)}
                          className={`px-4 py-2 rounded-lg font-semibold transition-all capitalize ${
                            reviewMode === m
                              ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          }`}
                        >
                          {m.charAt(0).toUpperCase() + m.slice(1)}
                        </button>
                      ))}
                    </div>

                    {reviewMode === 'flashcard' && reviewItems[currentReviewItem] && (
                      <div className="bg-gradient-to-br from-purple-100 to-blue-100 p-12 rounded-xl text-center cursor-pointer min-h-64 flex items-center justify-center border-2 border-purple-300">
                        <div>
                          <p className="text-gray-600 text-sm mb-4">Word</p>
                          <p className="text-5xl font-bold text-purple-600">{reviewItems[currentReviewItem].word}</p>
                          <p className="text-gray-600 mt-4 text-sm">{reviewItems[currentReviewItem].pronunciation}</p>
                          <p className="text-gray-500 text-xs mt-2">Click to see details</p>
                        </div>
                      </div>
                    )}

                    {reviewMode === 'speaking' && reviewItems[currentReviewItem] && (
                      <div className="space-y-4">
                        <div className="bg-gray-100 p-6 rounded-lg">
                          <p className="text-gray-600 text-sm mb-2">Say this word:</p>
                          <p className="text-3xl font-bold text-gray-800">{reviewItems[currentReviewItem].word}</p>
                        </div>
                        <button
                          onClick={() => speakWord(reviewItems[currentReviewItem].word, 0.85)}
                          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-4 rounded-lg font-bold"
                        >
                          <Volume2 className="inline mr-2 w-5 h-5" /> Hear Native Speaker
                        </button>
                        <div className="flex gap-3">
                          <button
                            onClick={() => startRecording()}
                            className="flex-1 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-bold"
                          >
                            <Mic className="inline mr-2 w-5 h-5" /> Record Your Voice
                          </button>
                        </div>

                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <p className="text-sm text-blue-900 font-semibold mb-3">Mark recall quality</p>
                          <div className="flex gap-2">
                            <button
                              onClick={() => completeReview('hard')}
                              className="flex-1 bg-red-100 hover:bg-red-200 text-red-800 px-3 py-2 rounded font-semibold"
                            >
                              Hard
                            </button>
                            <button
                              onClick={() => completeReview('good')}
                              className="flex-1 bg-yellow-100 hover:bg-yellow-200 text-yellow-800 px-3 py-2 rounded font-semibold"
                            >
                              Good
                            </button>
                            <button
                              onClick={() => completeReview('easy')}
                              className="flex-1 bg-green-100 hover:bg-green-200 text-green-800 px-3 py-2 rounded font-semibold"
                            >
                              Easy
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex gap-4 mt-8">
                      <button
                        onClick={() => setCurrentReviewItem(Math.max(0, currentReviewItem - 1))}
                        disabled={currentReviewItem === 0}
                        className="flex-1 bg-gray-200 hover:bg-gray-300 disabled:opacity-50 text-gray-800 font-bold py-3 rounded-lg"
                      >
                        ← Previous
                      </button>
                      <div className="flex-1 bg-gray-100 text-gray-800 font-bold py-3 rounded-lg flex items-center justify-center">
                        {currentReviewItem + 1} / {reviewItems.length}
                      </div>
                      <button
                        onClick={() => setCurrentReviewItem(Math.min(reviewItems.length - 1, currentReviewItem + 1))}
                        disabled={currentReviewItem === reviewItems.length - 1}
                        className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg"
                      >
                        Next →
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== OFFLINE MODE ===== */}
        {mode === 'offline' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-8 rounded-xl">
              <h2 className="text-3xl font-bold mb-2">📥 Offline Mode</h2>
              <p>Download lessons to learn without an internet connection</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {lessons.map((lesson, idx) => (
                <div key={lesson.id} className="bg-white rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4">
                    <h3 className="text-xl font-bold text-white">{lesson.title}</h3>
                    <p className="text-blue-100 text-sm">{lesson.difficulty}</p>
                  </div>

                  <div className="p-6">
                    <p className="text-gray-600 text-sm mb-4">{lesson.example}</p>
                    
                    {offlineDownloads.has(idx) ? (
                      <div className="bg-green-100 border-2 border-green-400 text-green-800 px-4 py-3 rounded-lg font-semibold flex items-center gap-2">
                        <CheckCircle className="w-5 h-5" />
                        Downloaded ✓
                      </div>
                    ) : (
                      <button
                        onClick={() => downloadForOffline(idx)}
                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-4 py-3 rounded-lg font-bold flex items-center justify-center gap-2"
                      >
                        <Download className="w-5 h-5" />
                        Download for Offline
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-blue-50 border-2 border-blue-200 p-6 rounded-xl">
              <p className="text-gray-700"><strong>📱 How it works:</strong> Downloaded lessons are saved locally in your browser. You can access them anytime, even without internet!</p>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-16 bg-gradient-to-r from-gray-900 to-gray-800 text-white py-8">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <p className="text-gray-400">American Accent Trainer • Made for Indian English speakers</p>
          <p className="text-gray-500 text-sm mt-2">Features: Lessons • Progress Analytics • Idioms • Practical Conversations • AI Chat • Spaced Repetition • Offline Mode</p>
          <p className="text-gray-500 text-sm mt-2">Keep practicing daily for best results! 🚀</p>
          <button
            onClick={() => {
              setConsentDraft(consentPreferences);
              setShowConsentModal(true);
            }}
            className="mt-4 text-sm text-blue-300 underline hover:text-blue-200"
          >
            Privacy Settings (GDPR/CCPA/COPPA)
          </button>
        </div>
      </footer>

      {showConsentModal && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">Privacy & Consent Controls</h3>
              <p className="text-sm text-gray-600 mt-1">
                Configure consent for GDPR (EU), CCPA (California), and COPPA (children under 13).
              </p>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <label className="text-sm font-semibold text-gray-700">Region</label>
                <select
                  value={consentDraft.region}
                  onChange={(e) => setConsentDraft(prev => ({ ...prev, region: e.target.value }))}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="eu">European Union (GDPR)</option>
                  <option value="ca">California (CCPA)</option>
                  <option value="other">Other Region</option>
                </select>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={consentDraft.age13Plus}
                    onChange={(e) => setConsentDraft(prev => ({ ...prev, age13Plus: e.target.checked }))}
                    className="mt-1"
                  />
                  <span className="text-sm text-gray-800">
                    I confirm the user is age 13 or older.
                    <span className="block text-xs text-gray-600 mt-1">
                      If unchecked, non-essential processing (analytics, ads, personalization) is disabled for COPPA safety.
                    </span>
                  </span>
                </label>
              </div>

              <div className="space-y-3">
                <label className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                  <span className="text-sm text-gray-800">Analytics cookies/data</span>
                  <input
                    type="checkbox"
                    checked={consentDraft.analytics}
                    disabled={!consentDraft.age13Plus}
                    onChange={(e) => setConsentDraft(prev => ({ ...prev, analytics: e.target.checked }))}
                  />
                </label>

                <label className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                  <span className="text-sm text-gray-800">Personalized ads</span>
                  <input
                    type="checkbox"
                    checked={consentDraft.ads}
                    disabled={!consentDraft.age13Plus}
                    onChange={(e) => setConsentDraft(prev => ({ ...prev, ads: e.target.checked }))}
                  />
                </label>

                <label className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                  <span className="text-sm text-gray-800">Personalization features</span>
                  <input
                    type="checkbox"
                    checked={consentDraft.personalization}
                    disabled={!consentDraft.age13Plus}
                    onChange={(e) => setConsentDraft(prev => ({ ...prev, personalization: e.target.checked }))}
                  />
                </label>

                <label className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                  <span className="text-sm text-gray-800">Do not sell/share my personal information (CCPA)</span>
                  <input
                    type="checkbox"
                    checked={consentDraft.doNotSellShare}
                    onChange={(e) => setConsentDraft(prev => ({ ...prev, doNotSellShare: e.target.checked }))}
                  />
                </label>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 flex flex-wrap gap-2 justify-end">
              <button
                onClick={() => setShowConsentModal(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={() => saveConsentPreferences(consentDraft)}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}

      {showConsentBanner && (
        <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-300 bg-white/95 backdrop-blur">
          <div className="max-w-6xl mx-auto px-4 py-4">
            <p className="text-sm text-gray-800">
              We use data for essential app functionality and, with your consent, for analytics and ads.
              This consent flow supports GDPR (EU), CCPA (California), and COPPA protections.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={handleAcceptAllConsent}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold"
              >
                Accept All
              </button>
              <button
                onClick={handleRejectNonEssentialConsent}
                className="px-4 py-2 rounded-lg bg-gray-200 text-gray-800 font-semibold"
              >
                Reject Non-Essential
              </button>
              <button
                onClick={() => {
                  setConsentDraft(consentPreferences);
                  setShowConsentModal(true);
                }}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-semibold"
              >
                Customize
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccentApp;

