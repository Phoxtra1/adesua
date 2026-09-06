import React from 'react';
import DocViewer, { DocViewerRenderers } from "@cyntler/react-doc-viewer";

export default function TestDocViewer() {
  const docs = [
    { uri: "https://file-examples.com/wp-content/storage/2017/02/file-sample_100kB.docx" }
  ];
  return <DocViewer documents={docs} pluginRenderers={DocViewerRenderers} />;
}
