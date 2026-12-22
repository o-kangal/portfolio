/** Where the markdown version of a page is served: "/projects/" has "/projects/index.md". */
export const markdownPath = (page: string): string => `${page}index.md`;

export const skillName = 'onur-kangal';
export const skillPath = `/.well-known/agent-skills/${skillName}/SKILL.md`;
export const skillIndexPath = '/.well-known/agent-skills/index.json';
export const apiCatalogPath = '/.well-known/api-catalog';
export const aiCatalogPath = '/.well-known/ai-catalog.json';
