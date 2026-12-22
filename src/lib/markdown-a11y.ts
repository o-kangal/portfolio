// Finishes what Markdown leaves out for assistive technology.
import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri';

/** Labels a task list's checkbox with the text beside it: "- [ ] text" gives it no name. */
export const markdownPlugins: NonNullable<SatteriProcessorOptions['hastPlugins']> = [
  {
    name: 'labelled-tasks',
    element: {
      filter: ['li'],
      visit(node) {
        const classes = node.properties['className'];
        if (!Array.isArray(classes) || !classes.includes('task-list-item')) return undefined;
        return {
          ...node,
          children: [
            { type: 'element', tagName: 'label', properties: {}, children: [...node.children] },
          ],
        };
      },
    },
  },
];
