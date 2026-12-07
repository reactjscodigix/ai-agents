export const PROMPT_CATEGORIES = [
  'Software Development', 'Business', 'Marketing', 'Healthcare',
  'Manufacturing', 'Education', 'Content Writing', 'Data Analysis',
]

const p = (id, category, title, text) => ({ id, category, title, text, favorite: false, builtin: true })

export const DEFAULT_PROMPTS = [
  p('d1', 'Software Development', 'Code review', 'Review the following code for bugs, security issues and readability. Suggest concrete improvements:\n\n'),
  p('d2', 'Software Development', 'Explain this error', 'Explain this error message, the likely root causes, and how to fix it:\n\n'),
  p('d3', 'Business', 'SWOT analysis', 'Create a SWOT analysis for the following business or idea:\n\n'),
  p('d4', 'Business', 'Executive summary', 'Write a concise executive summary of the following document for senior leadership:\n\n'),
  p('d5', 'Marketing', 'Campaign ideas', 'Brainstorm 10 creative marketing campaign ideas for this product and audience:\n\n'),
  p('d6', 'Marketing', 'Ad copy variants', 'Write 5 short ad copy variants (with headlines) for:\n\n'),
  p('d7', 'Healthcare', 'Patient-friendly explanation', 'Explain the following medical concept in plain language for a patient. Include a reminder to consult a clinician:\n\n'),
  p('d8', 'Manufacturing', 'Root cause analysis', 'Perform a 5-Whys root cause analysis for this production issue:\n\n'),
  p('d9', 'Education', 'Lesson plan', 'Create a 45-minute lesson plan with objectives, activities and a short quiz on:\n\n'),
  p('d10', 'Content Writing', 'Blog outline', 'Write a detailed blog post outline with an engaging hook for the topic:\n\n'),
  p('d11', 'Content Writing', 'Rewrite tone', 'Rewrite the following text in a clear, friendly, professional tone:\n\n'),
  p('d12', 'Data Analysis', 'Analyze dataset', 'Analyze the attached data. Summarize key trends, outliers and suggest next analysis steps.'),
]
