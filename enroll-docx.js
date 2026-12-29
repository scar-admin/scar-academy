// Minimal uncompressed ZIP for a self-contained WordprocessingML package.
window.enrollmentDocument = (() => {
  const utf8 = new TextEncoder();
  const table = Uint32Array.from({length:256},(_,n)=>{
    for(let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0);
    return n;
  });
  function crc32(bytes) {
    let crc=0xffffffff;
    for(const b of bytes) crc=(crc>>>8)^table[(crc^b)&255];
    return (crc^0xffffffff)>>>0;
  }
  function zip(files) {
    const u16=n=>[n&255,n>>>8&255], u32=n=>[...u16(n),...u16(n>>>16)];
    const chunks=[], directory=[];
    let offset=0;
    for(const [name,value] of Object.entries(files)) {
      const path=utf8.encode(name), content=typeof value==='string'?utf8.encode(value):value;
      const info=[20,0,0,0,0,0,0,0,33,0,...u32(crc32(content)),...u32(content.length),...u32(content.length),...u16(path.length),0,0];
      const header=Uint8Array.of(80,75,3,4,...info,...path);
      chunks.push(header,content);
      directory.push(Uint8Array.of(80,75,1,2,20,0,...info,0,0,0,0,0,0,0,0,0,0,...u32(offset),...path));
      offset+=header.length+content.length;
    }
    const count=u16(directory.length), size=directory.reduce((sum,row)=>sum+row.length,0);
    chunks.push(...directory,Uint8Array.of(80,75,5,6,0,0,0,0,...count,...count,...u32(size),...u32(offset),0,0));
    return new Blob(chunks,{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
  }
  const escape=s=>s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const ns='http://schemas.openxmlformats.org';
  const office=ns+'/officeDocument/2006/relationships';
  const rels=content=>`<Relationships xmlns="${ns}/package/2006/relationships">${content}</Relationships>`;
  const run=(text,color,size,bold=false)=>`<w:r><w:rPr><w:rFonts w:ascii="Microsoft YaHei" w:eastAsia="微软雅黑"/>${bold?'<w:b/>':''}<w:color w:val="${color}"/><w:sz w:val="${size}"/></w:rPr>${text.split('\n').map(line=>`<w:t xml:space="preserve">${escape(line)}</w:t>`).join('<w:br/>')}</w:r>`;
  const heading=(title,size=25)=>`<w:p><w:pPr><w:keepNext/><w:spacing w:before="210" w:after="140"/></w:pPr>${run(title,'333333',size,true)}</w:p>`;
  return (fields,images=[],placement='end')=>{
    const files={
      '[Content_Types].xml':`<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
      '_rels/.rels':rels(`<Relationship Id="rId1" Type="${office}/officeDocument" Target="word/document.xml"/>`)
    };
    const relationships=[];
    const drawings=images.map((image,i)=>{
      const n=i+1;
      files[`word/media/reference${n}.jpg`]=image.bytes;
      relationships.push(`<Relationship Id="rId${n}" Type="${office}/image" Target="media/reference${n}.jpg"/>`);
      const scale=Math.min(5050000/image.width,7000000/image.height,9525);
      const size=`cx="${Math.round(image.width*scale)}" cy="${Math.round(image.height*scale)}"`;
      const drawing=ns+'/drawingml/2006';
      return `<w:p><w:r><w:drawing><wp:inline xmlns:wp="${drawing}/wordprocessingDrawing" xmlns:a="${drawing}/main" xmlns:pic="${drawing}/picture"><wp:extent ${size}/><wp:docPr id="${n}" name="人设参考图 ${n}"/><a:graphic><a:graphicData uri="${drawing}/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="reference${n}.jpg"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${size}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    }).join('');
    if(images.length)files['word/_rels/document.xml.rels']=rels(relationships.join(''));
    let body=heading('斯卡尔学院：人设表',48);
    for(const [label,value] of fields){
      if(['性格','愈痕者认证','背景'].includes(label)) body+='<w:p/>';
      const lines=(value||'').split(/\r?\n/);
      for(const [i,line] of lines.entries()){
        const text=(i===0?label+'：':'')+line;
        body+=`<w:p><w:pPr><w:spacing w:after="60" w:line="350" w:lineRule="auto"/></w:pPr>${run(text,'333333',22)}</w:p>`;
      }
      if(label==='衣着' && placement==='inline')body+=drawings;
    }
    if(drawings && placement!=='inline')body+=drawings;
    files['word/document.xml']=`<w:document xmlns:w="${ns}/wordprocessingml/2006/main" xmlns:r="${office}"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1800" w:bottom="1440" w:left="1800" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    return zip(files);
  };
})();
