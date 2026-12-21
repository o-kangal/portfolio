import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';

import { contentCollections as c } from './content.schemas';

const files = (name: keyof typeof c) =>
  glob({ base: `./src/content/${name}`, pattern: c[name].pattern });

export const collections = {
  profile: defineCollection({ loader: files('profile'), schema: c.profile.schema }),
  experience: defineCollection({ loader: files('experience'), schema: c.experience.schema }),
  projects: defineCollection({
    loader: files('projects'),
    schema: ({ image }) => c.projects.schema(image),
  }),
  skills: defineCollection({ loader: files('skills'), schema: c.skills.schema }),
  education: defineCollection({ loader: files('education'), schema: c.education.schema }),
  articles: defineCollection({ loader: files('articles'), schema: c.articles.schema }),
  certifications: defineCollection({
    loader: files('certifications'),
    schema: ({ image }) => c.certifications.schema(image),
  }),
};
