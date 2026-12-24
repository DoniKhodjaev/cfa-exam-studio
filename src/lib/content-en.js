export const texts = Object.values(import.meta.glob("../../content/en/*.txt", { query: "?raw", import: "default", eager: true }));
