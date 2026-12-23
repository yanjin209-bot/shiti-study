"""Convert body paragraphs, tables and common Word math to editable exam text."""
import json
import os
import re
import io
from contextlib import redirect_stdout
import posixpath
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
import zipfile

def name(el):
    return el.tag.rsplit('}',1)[-1]

def attr(el,key,default=''):
    if el is not None:
        for field,value in el.attrib.items():
            if field.rsplit('}',1)[-1]==key:
                return value
    return default

def xml(path):
    if doc.getinfo(path).file_size>24_000_000:
        raise ValueError('too large')
    data=doc.read(path)
    if b'<!DOCTYPE' in data.upper():
        raise ValueError('unsupported xml')
    return ET.fromstring(data)

def child(el,k):
    return next((x for x in el if name(x)==k),None)

def equation(el):
    k=name(el)
    if k=='t':
        token=el.text or ''
        if token in ('sin','cos','tan','ln','exp','log'):return chr(92)+token+' '
        return token.replace('−','-')
    if k.endswith('Pr'):return ''
    def value(field):
        return ''.join(equation(x) for x in el if name(x)==field)
    def prop(field,default):
        props=child(el,k+'Pr')
        return attr(child(props,field),'val',default) if props is not None else default
    if k=='f':return r'\frac{'+value('num')+'}{'+value('den')+'}'
    if k in ('sSup','sSub','sSubSup','nary'):
        op=prop('chr','∫')
        base={'∫':r'\int ','∑':r'\sum ','∏':r'\prod '}.get(op,op) if k=='nary' else '{'+value('e')+'}'
        for field,sign in [('sub','_'),('sup','^')]:
            part=value(field)
            if part:base+=sign+'{'+part+'}'
            elif k!='nary' and child(el,field) is not None:
                warnings.add('检测到空白上下标，请对照 PDF 原页。')
                base+=sign+r'{\square}'
        return base+(value('e') if k=='nary' else '')
    if k=='rad':
        return r'\sqrt'+('['+value('deg')+']' if value('deg') else '')+'{'+value('e')+'}'
    if k=='d':return prop('begChr','(')+','.join(equation(x) for x in el if name(x)=='e')+prop('endChr',')')
    if k=='m':return r'\begin{matrix}'+r'\\'.join(equation(x) for x in el if name(x)=='mr')+r'\end{matrix}'
    if k=='mr':return '&'.join(equation(x) for x in el if name(x)=='e')
    if k in ('bar','acc','limLow','limUpp','groupChr','eqArr'):
        warnings.add('存在复杂公式，请对照原卷核对符号。')
    return ''.join(equation(x) for x in el)

def embedded_math(el):
    from mtef_py.mtef import MTEF
    obj=next((x for x in el.iter() if name(x)=='OLEObject'),None)
    path=media.get(attr(obj,'id'),'')
    if not path.startswith('word/embeddings/'):return None
    try:
        if doc.getinfo(path).file_size>2_000_000:return None
        with redirect_stdout(io.StringIO()) as output:
            eq,err=MTEF.OpenBytes(doc.read(path))
            value=eq.Translate() if not err else ''
        if not value or 'not implement' in output.getvalue().lower():return None
        value=re.sub(r'\{\\text\{\[U\+([0-9a-fA-F]{4})\]\}\}',lambda m:chr(int(m.group(1),16)),value)
        value=re.sub(r'\{\s*\\rm\{\s*(.*?)\s*\}\s*\}',r'\1',value).replace(r'\sqrt[]',r'\sqrt')
        value=re.sub(r'(?<!\\)(sin|cos|tan|exp|ln)',r'\\\1 ',value)
        value=re.sub(r'\s+',' ',value).replace('{ ','{').replace(' }','}').replace(' ^','^')
        value=value.replace(r'\overset\rightarrow',r'\vec')
        if not value.strip('$ '):return None
        counts['mathType']+=1
        return '$'+value.strip('$ ')+'$'
    except (Exception,SystemExit):
        return None

def image(el):
    warnings.add('含插图或扫描页，请核对识别文字并补充图表条件。')
    ref=next((attr(x,'embed') or attr(x,'id') for x in el.iter() if name(x) in ('blip','imagedata')),None)
    path=media.get(ref,'')
    default='【插图，请对照原卷】'
    if path in images:return images[path]
    if not path.startswith('word/media/') or len(images)>=12:return default
    images[path]=default
    try:
        if doc.getinfo(path).file_size>12_000_000:return default
        with tempfile.NamedTemporaryFile(suffix='.img') as tmp:
            tmp.write(doc.read(path))
            tmp.flush()
            txt=subprocess.check_output(['.local/ocr',tmp.name],timeout=10,stderr=subprocess.DEVNULL).decode().strip()
            if txt:images[path]='\n【图片文字】'+txt+'\n'
    except (KeyError,OSError,subprocess.SubprocessError): pass
    return images[path]

def render(el):
    k=name(el)
    if k=='t':return el.text or ''
    if k in ('tab','br','cr'):return '\t' if k=='tab' else '\n'
    if k in ('del','instrText','fallback','Fallback'):return ''
    if k=='object':
        eq=embedded_math(el)
        if eq:return eq
        counts['unresolved']+=1
    if k in ('drawing','object','pict'):
        if any(name(x)=='txbxContent' for x in el.iter()):
            return ''.join(render(x) for x in el.iter() if name(x)=='txbxContent')
        return image(el)
    if k=='oMath':
        counts['wordMath']+=1
        value=equation(el)
        value=re.sub(r"\^\{('+)\}",r'\1',value)
        if value.count('{')==value.count('}')+1 and value.startswith('{') and re.match(r'^\{[^{}]* \{',value):
            value=value[1:]
        if value.count('{')!=value.count('}'):
            warnings.add('公式括号残缺，请对照 PDF 原卷。')
        return '$'+value+'$'
    if k=='tr':return '\t'.join(render(x).strip() for x in el if name(x)=='tc')+'\n'
    text=''.join(render(x) for x in el)
    if k=='p':return text+'\n'
    if k=='r':
        pos=next((attr(x,'val') for x in el.iter() if name(x)=='vertAlign'),None)
        if pos in ('superscript','subscript'):return ('^' if pos=='superscript' else '_')+'{'+text+'}'
    return text

sys.path.insert(0,os.path.join(os.path.dirname(__file__),'vendor','mtef'))
counts=dict(mathType=0,wordMath=0,unresolved=0)
warnings=set()
media={}
images={}
with zipfile.ZipFile(sys.argv[1]) as doc:
    if 'word/_rels/document.xml.rels' in doc.namelist():
        for rel in xml('word/_rels/document.xml.rels'):
            if attr(rel,'TargetMode')!='External':
                media[attr(rel,'Id')]=posixpath.normpath(posixpath.join('word',attr(rel,'Target'))).lstrip('/')
    text=render(xml('word/document.xml')).strip()
    print(json.dumps(dict(text=text,counts=counts,warning=' '.join(sorted(warnings))),ensure_ascii=False))

