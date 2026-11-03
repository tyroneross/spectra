import {describe,it,expect} from 'vitest'
import {validPages,moveSection,changeDepth,pagesFromText,pageMarkdown} from '../../templates/page-editor.mjs'
const sections=()=>[
  {id:'a',level:2,heading:'Current work',body:'Opening content.'},
  {id:'b',level:3,heading:'AI infrastructure',body:'An AI offer.'},
  {id:'c',level:3,heading:'Investing',body:'Founder perspective.'},
  {id:'d',level:2,heading:'Background',body:'Earlier experience.'},
  {id:'e',level:3,heading:'Research',body:'Simulation.'},
  {id:'f',level:2,heading:'Education',body:'Degree.'}
]
describe('page section structure',()=>{
  it('moves only siblings and carries all descendants',()=>{
    const s=sections();expect(moveSection(s,0,3)).toBe(true);expect(s.map(s=>s.id)).toEqual(['d','e','a','b','c','f'])
    const snapshot=structuredClone(s);expect(moveSection(s,1,3)).toBe(false);expect(s).toEqual(snapshot)
  })
  it('nests a subtree and unnests it after all remaining parent content',()=>{
    const s=sections();expect(changeDepth(s,3,'nest')).toBe(true);expect(s[3].level).toBe(3);expect(s[4].level).toBe(4)
    expect(changeDepth(s,1,'unnest')).toBe(true);expect(s.map(s=>s.id)).toEqual(['a','c','d','e','b','f']);expect(s[4].level).toBe(2)
    expect(validPages([{id:'p',title:'About',sections:s}])).toBe(true)
  })
  it('rejects skipped levels and duplicate IDs and depth overflow',()=>{
    const s=sections();expect(validPages([{id:'p',title:'About',sections:[{...s[0],level:3}]}])).toBe(false)
    expect(validPages([{id:'a',title:'About',sections:s}])).toBe(false)
    s[4].level=4;const snapshot=structuredClone(s);expect(changeDepth(s,3,'nest')).toBe(false);expect(s).toEqual(snapshot)
  })
  it('imports explicit headings into pages without mixing their body content',()=>{
    const pages=pagesFromText('# About\n\n## Current work\n\nOne paragraph.\n\n### AI\n\nIts detail.\n\n# Contact\n\n## Reach me\n\nContact content.','Test')
    expect(pages).toHaveLength(2);expect(pages[0].sections.map(s=>s.level)).toEqual([2,3]);expect(pages[0].sections[0].body).toBe('One paragraph.')
    expect(pageMarkdown(pages)).toContain('### AI\n\nIts detail.');expect(pageMarkdown(pages)).toContain('# Contact')
  })
  it('keeps plain unstructured prose in one editable section',()=>{
    const text='An opening.\n\nA complete paragraph.';const pages=pagesFromText(text,'About');expect(pages[0].sections[0].body).toBe(text)
  })
})
