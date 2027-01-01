// Safe mini-markdown for AI coach text: headings, bold/italic, numbered and
// bullet lists, paragraphs. Builds React elements only — model output is
// never injected as HTML, so a prompt-injected reply cannot run markup.
function inline(text,key){
  const parts=String(text).split(/(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|`[^`]+`)/g);
  return parts.map((p,i)=>{
    if(/^\*\*[^*]+\*\*$/.test(p)||/^__[^_]+__$/.test(p))return <strong key={`${key}-${i}`}>{p.slice(2,-2)}</strong>;
    if(/^\*[^*]+\*$/.test(p))return <em key={`${key}-${i}`}>{p.slice(1,-1)}</em>;
    if(/^`[^`]+`$/.test(p))return <code key={`${key}-${i}`}>{p.slice(1,-1)}</code>;
    return p;
  });
}
export default function MarkdownText({text}){
  if(!text)return null;
  const blocks=[];let list=null;
  const flush=()=>{if(list){blocks.push(list);list=null;}};
  String(text).replace(/\r/g,'').split('\n').forEach((raw,idx)=>{
    const line=raw.trim();
    if(!line){flush();return;}
    const heading=line.match(/^#{1,4}\s+(.*)$/)||line.match(/^\*\*([^*]{2,60})\*\*:?$/);
    if(heading){flush();blocks.push(<h3 key={idx} style={{margin:'14px 0 6px'}}>{inline(heading[1].replace(/:$/,''),idx)}</h3>);return;}
    const num=line.match(/^\d+[.)]\s+(.*)$/),bul=line.match(/^[-*•]\s+(.*)$/);
    if(num||bul){
      const type=num?'ol':'ul';
      if(!list||list.type!==type){flush();list={type,items:[]};}
      list.items.push(<li key={idx} style={{margin:'4px 0'}}>{inline((num||bul)[1],idx)}</li>);
      return;
    }
    flush();blocks.push(<p key={idx} style={{margin:'8px 0'}}>{inline(line,idx)}</p>);
  });
  flush();
  return <div>{blocks.map((b,i)=>b&&b.type&&b.items
    ?(b.type==='ol'?<ol key={i} style={{margin:'6px 0',paddingLeft:22}}>{b.items}</ol>
                   :<ul key={i} style={{margin:'6px 0',paddingLeft:20}}>{b.items}</ul>)
    :b)}</div>;
}
