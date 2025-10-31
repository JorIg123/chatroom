import React from 'react';

const FileUploader = ({ onFileChange, accept = '*', id = 'fileInput' }) => {
  return (
    <input
      id={id}
      type="file"
      accept={accept}
      onChange={onFileChange}
      style={{ marginBottom: 8 }}
    />
  );
};

export default FileUploader;
