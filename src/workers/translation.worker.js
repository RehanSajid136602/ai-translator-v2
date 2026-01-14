// Translation Worker - handles chunked translation in background
self.onmessage = async function(e) {
  const { text, sourceLang, targetLang, chunks } = e.data;

  try {
    const results = [];
    const totalChunks = chunks.length;

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      
      // Calculate progress percentage
      const progress = ((i + 1) / totalChunks) * 100;
      
      self.postMessage({
        type: 'progress',
        current: i + 1,
        total: totalChunks,
        progress: progress,
        currentChunk: chunk.substring(0, 50) + '...'
      });

      const pair = sourceLang === 'auto' ? `autodetect|${targetLang}` : `${sourceLang}|${targetLang}`;
      
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${pair}&de=text@example.com`
      );
      
      const data = await res.json();
      
      if (data.responseStatus === 200) {
        results.push({
          success: true,
          translatedText: data.responseData.translatedText,
          detectedLang: data.responseData.detectedSourceLanguage
        });
      } else {
        results.push({
          success: false,
          error: `Translation failed for chunk ${i + 1}`
        });
      }
    }

    // Combine results
    const successfulResults = results.filter(r => r.success);
    const fullTranslation = successfulResults.map(r => r.translatedText).join(' ');
    const detectedLang = successfulResults[0]?.detectedLang || null;

    self.postMessage({
      type: 'complete',
      success: true,
      translation: fullTranslation,
      detectedLang: detectedLang,
      chunksProcessed: totalChunks
    });

  } catch (error) {
    self.postMessage({
      type: 'error',
      success: false,
      error: error.message
    });
  }
};