import '@testing-library/jest-dom';

if (!window.speechSynthesis) {
  Object.defineProperty(window, 'speechSynthesis', {
    writable: true,
    value: {
      cancel: () => {},
      speak: () => {},
      getVoices: () => [],
    },
  });
}

if (!window.SpeechSynthesisUtterance) {
  Object.defineProperty(window, 'SpeechSynthesisUtterance', {
    writable: true,
    value: function SpeechSynthesisUtterance(text) {
      this.text = text;
      this.rate = 1;
      this.pitch = 1;
      this.volume = 1;
      this.lang = 'en-US';
    },
  });
}

if (!window.URL.createObjectURL) {
  window.URL.createObjectURL = () => 'blob:mock-audio-url';
}

if (!window.URL.revokeObjectURL) {
  window.URL.revokeObjectURL = () => {};
}
