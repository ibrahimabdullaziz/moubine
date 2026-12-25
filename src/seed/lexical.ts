/** A minimal Lexical document: h2 headings, each followed by one paragraph. */
export function outline(sections: { heading: string; text: string }[], direction: 'ltr' | 'rtl') {
  const text = (value: string) => ({
    type: 'text',
    text: value,
    format: 0,
    detail: 0,
    mode: 'normal',
    style: '',
    version: 1,
  })
  const block = { format: '' as const, indent: 0, version: 1, direction }
  return {
    root: {
      type: 'root',
      ...block,
      children: sections.flatMap(({ heading, text: body }) => [
        { type: 'heading', tag: 'h2', ...block, children: [text(heading)] },
        { type: 'paragraph', textFormat: 0, textStyle: '', ...block, children: [text(body)] },
      ]),
    },
  }
}
