export const texts = Object.values(import.meta.glob("../../content/en/*.txt", { query: "?core", import: "default", eager: true }));
