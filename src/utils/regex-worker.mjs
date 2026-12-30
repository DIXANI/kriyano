import { testPattern } from './regex-tester.mjs';

self.onmessage = ({ data }) => {
  try {
    self.postMessage(testPattern(data));
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
