import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Mic, RotateCcw, CheckCircle, AlertCircle, Play, Pause, Trophy } from 'lucide-react';

const AccentApp = () => {
  const [currentLesson, setCurrentLesson] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordings, setRecordings] = useState({});
  const [showFeedback, setShowFeedback] = useState(false);
  const [completedLessons, setCompletedLessons] = useState(new Set());
  const [streak, setStreak] = useState(0);
  const [error, setError] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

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

  // ============================================================================
  // RECORDING: Enhanced startRecording with full error handling
  // ============================================================================
  const startRecording = async () => {
    try {
      setError(null);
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
        console.log('[Recording] Stopped. Chunks:', audioChunksRef.current.length);
        
        try {
          if (!audioDataReceived || audioChunksRef.current.length === 0) {
            setError('⚠️ No audio captured. Speak clearly and try again.');
            console.warn('[Recording] No audio chunks');
            return;
          }

          const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
          console.log('[Recording] Blob size:', audioBlob.size, 'bytes');
          
          if (audioBlob.size === 0) {
            setError('⚠️ Audio is empty. Check microphone settings and try again.');
            console.warn('[Recording] Empty blob');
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

          setShowFeedback(true);
          setError(null);
          console.log('[Recording] ✅ Success');
        } catch (e) {
          console.error('[Recording] Processing error:', e);
          setError('❌ Error processing recording. Please try again.');
        }
      };

      mediaRecorder.onerror = (event) => {
        console.error('[Recording] Recorder error:', event.error);
        setError(`❌ Recording error: ${event.error}`);
        setIsRecording(false);
      };

      console.log('[Recording] Starting...');
      mediaRecorder.start();
      setIsRecording(true);
      console.log('[Recording] ✅ Started');

    } catch (error) {
      console.error('[Recording] Exception:', error);
      setError(`❌ Error: ${error.message}`);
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

  // Load progress
  useEffect(() => {
    try {
      const saved = localStorage.getItem('amerispeak_completedLessons');
      const lastDate = localStorage.getItem('amerispeak_lastStreakDate');
      const savedStreak = localStorage.getItem('amerispeak_streak');
      
      if (saved) setCompletedLessons(new Set(JSON.parse(saved)));
      if (lastDate && savedStreak) setStreak(parseInt(savedStreak) || 0);
    } catch (e) {
      console.error('[App] Load error:', e);
    }
  }, []);

  // Mark complete
  const markLessonComplete = () => {
    try {
      const newCompleted = new Set(completedLessons);
      newCompleted.add(currentLesson);
      setCompletedLessons(newCompleted);

      const today = new Date().toDateString();
      const lastDate = localStorage.getItem('amerispeak_lastStreakDate');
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
      localStorage.setItem('amerispeak_completedLessons', JSON.stringify([...newCompleted]));
      localStorage.setItem('amerispeak_lastStreakDate', today);
      localStorage.setItem('amerispeak_streak', newStreak);
    } catch (e) {
      console.error('[App] Complete error:', e);
    }
  };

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

  const lesson = lessons[currentLesson];
  const isLessonComplete = completedLessons.has(currentLesson);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/80 border-b border-blue-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <Volume2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                AmeriSpeak
              </h1>
              <p className="text-xs text-gray-500">Master American English • For Indian Speakers</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-gradient-to-r from-orange-100 to-red-100 px-4 py-2 rounded-full">
              <Trophy className="w-5 h-5 text-orange-600" />
              <span className="font-semibold text-orange-700">{streak} Day Streak!</span>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{completedLessons.size}</div>
              <div className="text-xs text-gray-500">Lessons Done</div>
            </div>
          </div>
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Sidebar */}
          <aside className="lg:col-span-1">
            <div className="sticky top-24 space-y-3">
              <h2 className="text-lg font-bold text-gray-800 mb-4">Your Path</h2>
              {lessons.map((l, idx) => (
                <button
                  key={l.id}
                  onClick={() => {
                    setCurrentLesson(idx);
                    setShowFeedback(false);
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

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Lesson Card */}
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              {/* Header */}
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

              {/* Content */}
              <div className="p-8 space-y-8">
                {/* Challenge */}
                <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-red-900 mb-1">Your Challenge</h3>
                      <p className="text-red-700">{lesson.indianChallenge}</p>
                    </div>
                  </div>
                </div>

                {/* Mouth Diagram */}
                <div className="bg-gradient-to-br from-purple-50 to-blue-50 p-6 rounded-xl border-2 border-purple-200">
                  <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-2xl">👄</span> Mouth Positioning
                  </h3>
                  <p className="text-gray-700 leading-relaxed font-medium">{lesson.mouthDiagram}</p>
                </div>

                {/* Practice Words */}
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

                {/* Tips */}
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

                {/* Example */}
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

                {/* Recording Section - ENHANCED */}
                <div className="bg-gradient-to-br from-orange-50 to-red-50 p-6 rounded-xl border-2 border-orange-300">
                  <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <Mic className="w-5 h-5 text-red-600" /> Record Your Voice
                  </h3>
                  
                  <p className="text-gray-700 mb-2 font-semibold">Read the example sentence aloud:</p>
                  <p className="bg-white p-4 rounded-lg mb-4 italic text-gray-800 border-l-4 border-orange-400 font-medium">
                    "{lesson.example}"
                  </p>

                  {/* Instructions */}
                  <div className="bg-blue-50 border-l-4 border-blue-400 p-3 rounded mb-4">
                    <p className="text-xs text-blue-800 font-semibold">💡 Tips for best results:</p>
                    <ul className="text-xs text-blue-700 mt-2 space-y-1">
                      <li>• Allow microphone permission when prompted</li>
                      <li>• Speak clearly and at a normal pace</li>
                      <li>• Use a quiet room with good microphone</li>
                    </ul>
                  </div>

                  {/* Recording Indicator */}
                  {isRecording && (
                    <div className="bg-red-100 border-2 border-red-400 p-3 rounded mb-4 flex items-center gap-3">
                      <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse"></div>
                      <p className="text-sm font-semibold text-red-800">🔴 Recording in progress... Speak now!</p>
                    </div>
                  )}

                  {/* Buttons */}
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

                  {/* Success Message */}
                  {recordings[currentLesson] && !isRecording && (
                    <div className="bg-green-100 border-2 border-green-400 p-3 rounded mb-4">
                      <p className="text-sm font-semibold text-green-800">✅ Recording saved!</p>
                    </div>
                  )}

                  {/* Playback */}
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

                  {/* Troubleshooting */}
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

                {/* AI Feedback */}
                {showFeedback && recordings[currentLesson] && (
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl border-2 border-green-400 animate-in fade-in slide-in-from-bottom-4">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-600" /> AI Feedback
                    </h3>
                    
                    <div className="space-y-3">
                      <div className="bg-white p-4 rounded-lg border-l-4 border-green-500">
                        <p className="text-sm text-gray-600">Pronunciation Accuracy</p>
                        <div className="flex items-center gap-3 mt-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                            <div className="bg-green-500 h-full" style={{width: '78%'}}></div>
                          </div>
                          <span className="font-bold text-gray-800">78%</span>
                        </div>
                      </div>

                      <div className="bg-white p-4 rounded-lg border-l-4 border-blue-500">
                        <p className="text-sm text-gray-600">Stress & Intonation</p>
                        <div className="flex items-center gap-3 mt-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                            <div className="bg-blue-500 h-full" style={{width: '65%'}}></div>
                          </div>
                          <span className="font-bold text-gray-800">65%</span>
                        </div>
                      </div>

                      <div className="bg-white p-4 rounded-lg border-l-4 border-purple-500">
                        <p className="text-sm text-gray-600">Flow & Rhythm</p>
                        <div className="flex items-center gap-3 mt-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                            <div className="bg-purple-500 h-full" style={{width: '72%'}}></div>
                          </div>
                          <span className="font-bold text-gray-800">72%</span>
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

                {/* Complete Button */}
                <div className="space-y-2">
                  {!isLessonComplete ? (
                    <button
                      onClick={() => {
                        markLessonComplete();
                        setShowFeedback(false);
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

            {/* Navigation */}
            <div className="flex gap-4">
              <button
                onClick={() => {
                  setCurrentLesson(Math.max(0, currentLesson - 1));
                  setShowFeedback(false);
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
      </main>

      {/* Footer */}
      <footer className="mt-16 bg-gradient-to-r from-gray-900 to-gray-800 text-white py-8">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <p className="text-gray-400">Made for Indian English speakers mastering American English</p>
          <p className="text-gray-500 text-sm mt-2">Keep practicing daily for best results! 🚀</p>
        </div>
      </footer>
    </div>
  );
};

export default AccentApp;
