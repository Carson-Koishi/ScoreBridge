import { ImportFailure } from './errors'

export function decodeUtf8(bytes: Uint8Array): string {
  let xml: string
  try { xml = new TextDecoder('utf-8', { fatal: true }).decode(bytes) }
  catch { throw new ImportFailure('UNSUPPORTED_ENCODING', '文件不是有效的 UTF-8 文本。', '请在制谱软件中以 UTF-8 编码重新导出 MusicXML。') }
  const declaration = xml.match(/^\s*<\?xml\b[^?]*\?>/i)?.[0]
  const encoding = declaration?.match(/\bencoding\s*=\s*["']([^"']+)["']/i)?.[1]
  if (encoding && !/^utf-?8$/i.test(encoding)) {
    throw new ImportFailure('UNSUPPORTED_ENCODING', `暂不支持 ${encoding} 编码。`, '请重新导出为 UTF-8 编码的 MusicXML。')
  }
  return xml
}

/** XML envelope inspection only. Does not parse notes or validate musical semantics. */
export function parseXmlDocument(xml: string): { document: Document; warnings: string[] } {
  if (/<!ENTITY\b/i.test(xml) || /<!DOCTYPE\b[^>]*\[/i.test(xml)) {
    throw new ImportFailure('UNSAFE_XML', '文件包含不支持的实体或内部 DTD。', '请重新导出不含自定义实体的 MusicXML 文件。')
  }
  let removedDoctype = false
  const source = xml.replace(/<!DOCTYPE\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi, () => {
    removedDoctype = true
    return ''
  })
  const document = new DOMParser().parseFromString(source, 'application/xml')
  if (document.getElementsByTagName('parsererror').length || !document.documentElement) {
    throw new ImportFailure('INVALID_XML', 'XML 内容不完整或格式不正确。', '请从制谱软件重新导出文件；修改扩展名无法修复内容。')
  }
  return { document, warnings: removedDoctype ? ['已忽略外部 DTD 声明，未访问远程资源。'] : [] }
}

export function checkScoreXml(xml: string) {
  const { document, warnings } = parseXmlDocument(xml)
  const root = document.documentElement
  if (root.localName !== 'score-partwise') {
    throw new ImportFailure('UNSUPPORTED_ROOT', '这不是当前支持的 MusicXML partwise 文件。', '请导出为 MusicXML（partwise）；PDF、图片和其他 XML 暂不支持。')
  }

  let removedResource = false
  const resourceElements = new Set(['image', 'credit-image', 'link', 'part-link'])
  for (const element of [root, ...Array.from(root.getElementsByTagName('*'))]) {
    if (resourceElements.has(element.localName)) {
      element.remove()
      removedResource = true
      continue
    }
    for (const attribute of Array.from(element.attributes)) {
      if (['href', 'source', 'schemaLocation', 'noNamespaceSchemaLocation'].includes(attribute.localName)
          || (attribute.localName === 'base' && attribute.namespaceURI === 'http://www.w3.org/XML/1998/namespace')) {
        element.removeAttributeNode(attribute)
        removedResource = true
      }
    }
  }
  const walker = document.createTreeWalker(document, 64 /* SHOW_PROCESSING_INSTRUCTION */)
  const instructions: Node[] = []
  while (walker.nextNode()) instructions.push(walker.currentNode)
  for (const instruction of instructions) {
    instruction.parentNode?.removeChild(instruction)
    removedResource = true
  }
  if (removedResource) warnings.push('已忽略谱面中的外部资源引用，原始文件内容仍保留在内存中。')
  const title = root.querySelector('work > work-title, movement-title')?.textContent?.trim().slice(0, 200) || null
  return { document, warnings, checkedXml: new XMLSerializer().serializeToString(document), title, version: root.getAttribute('version') }
}
