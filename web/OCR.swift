import Foundation
import AppKit
import PDFKit
import Vision
func readImage(_ image:NSImage) throws -> String {
    guard let cg = image.cgImage(forProposedRect:nil,context:nil,hints:nil) else {return ""}
    let request=VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.recognitionLanguages=["zh-Hans","en-US"]
    request.usesLanguageCorrection=true
    try VNImageRequestHandler(cgImage:cg).perform([request])
    return (request.results ?? []).compactMap{$0.topCandidates(1).first?.string}.joined(separator:"\n")
}
let url=URL(fileURLWithPath:CommandLine.arguments[1])
do {
 if url.pathExtension=="pdf",let pdf=PDFDocument(url:url) {
    guard !pdf.isLocked && pdf.pageCount<=80 else {exit(3)}
    for i in 0..<pdf.pageCount {
       try autoreleasepool {
          guard let page=pdf.page(at:i) else {return}
          let txt=page.string ?? ""
          print("【页码 \(i+1)】")
          if txt.trimmingCharacters(in:.whitespacesAndNewlines).count>25 { print(txt) }
          else {
              let size=page.bounds(for:.mediaBox).size
              let scale=2200/max(size.width,size.height,1)
              print(try readImage(page.thumbnail(of:NSSize(width:size.width*scale,height:size.height*scale),for:.mediaBox)))
          }
       }
    }
 } else if let img=NSImage(contentsOf:url){print(try readImage(img))}
 else {exit(2)}
} catch {exit(2)}
