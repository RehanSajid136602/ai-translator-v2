import { splitTextIntoChunks } from '../utils/chunking.js';

export class TranslationWorker {
  constructor() {
    this.worker = null;
    this.isRunning = false;
    this.abortController = null;
  }

  initialize() {
    if (this.worker) {
      return this.worker;
    }

    this.worker = new Worker(
      new URL('../workers/translation.worker.js', import.meta.url),
      { type: 'module' }
    );

    this.worker.onmessage = (e) => {
      const { type, ...data } = e.data;
      
      switch (type) {
        case 'progress':
          this.onProgress?.(data);
          break;
        case 'complete':
          this.onComplete?.(data);
          break;
        case 'error':
          this.onError?.(data);
          break;
      }
    };

    this.worker.onerror = (error) => {
      this.onError?.({ error: error.message });
    };

    return this.worker;
  }

  translate(text, sourceLang, targetLang) {
    if (this.isRunning) {
      this.abort();
    }

    this.abortController = new AbortController();
    this.isRunning = true;

    const worker = this.initialize();
    
    // Split text into chunks
    const chunks = splitTextIntoChunks(text, 4000);
    
    // Send to worker
    worker.postMessage({
      text,
      sourceLang,
      targetLang,
      chunks
    });

    return {
      abort: () => this.abort()
    };
  }

  abort() {
    if (this.abortController) {
      this.abortController.abort();
    }
    this.isRunning = false;
    this.abortController = null;
  }

  terminate() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.isRunning = false;
    }
  }

  // Event handlers (to be set by the caller)
  onProgress = null;
  onComplete = null;
  onError = null;
}

// Singleton instance
export const translationWorker = new TranslationWorker();