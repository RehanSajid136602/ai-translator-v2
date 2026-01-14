export const splitTextIntoChunks = (text, chunkSize = 4000) => {
  const chunks = [];
  let remainingText = text;

  while (remainingText.length > chunkSize) {
    // Try to split at paragraph boundaries first
    let splitIndex = remainingText.lastIndexOf('\n\n', chunkSize);
    if (splitIndex > chunkSize * 0.5) {
      chunks.push(remainingText.substring(0, splitIndex));
      remainingText = remainingText.substring(splitIndex + 2);
      continue;
    }

    // Try to split at sentence boundaries
    splitIndex = remainingText.lastIndexOf('. ', chunkSize);
    if (splitIndex > chunkSize * 0.5) {
      chunks.push(remainingText.substring(0, splitIndex + 1));
      remainingText = remainingText.substring(splitIndex + 2);
      continue;
    }

    // Try to split at line breaks
    splitIndex = remainingText.lastIndexOf('\n', chunkSize);
    if (splitIndex > chunkSize * 0.5) {
      chunks.push(remainingText.substring(0, splitIndex));
      remainingText = remainingText.substring(splitIndex + 1);
      continue;
    }

    // Try to split at word boundaries
    splitIndex = remainingText.lastIndexOf(' ', chunkSize);
    if (splitIndex > chunkSize * 0.5) {
      chunks.push(remainingText.substring(0, splitIndex));
      remainingText = remainingText.substring(splitIndex + 1);
      continue;
    }

    // Force split at chunkSize if no good boundary found
    chunks.push(remainingText.substring(0, chunkSize));
    remainingText = remainingText.substring(chunkSize);
  }

  if (remainingText) {
    chunks.push(remainingText);
  }

  return chunks;
};