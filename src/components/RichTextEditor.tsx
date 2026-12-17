import { useMemo, useRef } from 'react'
import ReactQuill from 'react-quill'
import 'react-quill/dist/quill.snow.css'

// Cast to avoid React 18 / react-quill JSX type incompatibility
const ReactQuillComponent = ReactQuill as any

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({ value, onChange, placeholder }) => {
  const quillRef = useRef<ReactQuill>(null)

  // Enhanced toolbar with full WYSIWYG features
  const modules = useMemo(() => ({
    toolbar: {
      container: [
        [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
        [{ 'font': [] }],
        [{ 'size': ['small', false, 'large', 'huge'] }],
        ['bold', 'italic', 'underline', 'strike', 'blockquote'],
        [{ 'list': 'ordered'}, { 'list': 'bullet' }, { 'indent': '-1'}, { 'indent': '+1' }],
        [{ 'script': 'sub'}, { 'script': 'super' }],
        [{ 'direction': 'rtl' }],
        [{ 'color': [] }, { 'background': [] }],
        [{ 'align': [] }],
        ['link', 'image', 'video'],
        ['code-block'],
        ['clean']
      ],
      handlers: {
        // Custom link handler with better UX
        link: function(value: boolean) {
          if (value) {
            const quill = quillRef.current?.getEditor()
            if (!quill) return

            const range = quill.getSelection(true)
            if (range) {
              const url = prompt('Enter the URL:')
              if (url) {
                const text = quill.getText(range.index, range.length)
                if (text && text.trim()) {
                  // Text is selected — wrap it as a link
                  quill.formatText(range.index, range.length, 'link', url)
                } else {
                  // No selection — insert URL text as a link
                  quill.insertText(range.index, url, 'link', url)
                  // setSelection requires (index, length) — move cursor past the inserted text
                  quill.setSelection(range.index + url.length, 0)
                }
              }
            }
          } else {
            // Remove link
            const quill = quillRef.current?.getEditor()
            if (quill) {
              quill.format('link', false)
            }
          }
        },
        // Enhanced image handler
        image: function() {
          const quill = quillRef.current?.getEditor()
          if (!quill) return

          const range = quill.getSelection(true)
          if (range) {
            const url = prompt('Enter image URL:')
            if (url) {
              quill.insertEmbed(range.index, 'image', url)
              quill.setSelection(range.index + 1, 0)
            }
          }
        },
        // Video handler
        video: function() {
          const quill = quillRef.current?.getEditor()
          if (!quill) return

          const range = quill.getSelection(true)
          if (range) {
            const url = prompt('Enter video URL:')
            if (url) {
              quill.insertEmbed(range.index, 'video', url)
              quill.setSelection(range.index + 1, 0)
            }
          }
        }
      }
    },
    clipboard: {
      matchVisual: false,
    },
    history: {
      delay: 1000,
      maxStack: 50,
      userOnly: true
    }
  }), [])

  const formats = [
    'header', 'font', 'size',
    'bold', 'italic', 'underline', 'strike', 'blockquote',
    'list', 'bullet', 'indent',
    'script',
    'direction',
    'color', 'background',
    'align',
    'link', 'image', 'video',
    'code-block'
  ]

  return (
    <div className="rich-text-editor">
      <ReactQuillComponent
        ref={quillRef}
        theme="snow"
        value={value}
        onChange={onChange}
        modules={modules}
        formats={formats}
        placeholder={placeholder || 'Write your content here...'}
        style={{ minHeight: '300px' }}
      />
      <style>{`
        .rich-text-editor .ql-container {
          min-height: 400px;
          font-size: 15px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
        }
        .rich-text-editor .ql-editor {
          min-height: 400px;
          line-height: 1.6;
        }
        .rich-text-editor .ql-toolbar {
          border-top: 1px solid #e5e7eb;
          border-left: 1px solid #e5e7eb;
          border-right: 1px solid #e5e7eb;
          border-radius: 0.5rem 0.5rem 0 0;
          background: #f9fafb;
          padding: 12px;
        }
        .rich-text-editor .ql-container {
          border-bottom: 1px solid #e5e7eb;
          border-left: 1px solid #e5e7eb;
          border-right: 1px solid #e5e7eb;
          border-radius: 0 0 0.5rem 0.5rem;
        }
        .rich-text-editor .ql-editor.ql-blank::before {
          color: #9ca3af;
          font-style: normal;
        }
        .rich-text-editor .ql-editor a {
          color: #2563eb;
          text-decoration: underline;
        }
        .rich-text-editor .ql-editor a:hover {
          color: #1d4ed8;
        }
        .rich-text-editor .ql-editor img {
          max-width: 100%;
          height: auto;
          border-radius: 0.5rem;
          margin: 1em 0;
        }
        .rich-text-editor .ql-editor video {
          max-width: 100%;
          height: auto;
          border-radius: 0.5rem;
          margin: 1em 0;
        }
        .rich-text-editor .ql-editor blockquote {
          border-left: 4px solid #3b82f6;
          margin: 1em 0;
          font-style: italic;
          color: #4b5563;
          background: #f3f4f6;
          padding: 1em;
          border-radius: 0.25rem;
        }
        .rich-text-editor .ql-editor pre.ql-syntax {
          background: #1f2937;
          color: #f9fafb;
          padding: 1em;
          border-radius: 0.5rem;
          overflow-x: auto;
          margin: 1em 0;
        }
        .rich-text-editor .ql-editor code {
          background: #f3f4f6;
          padding: 0.2em 0.4em;
          border-radius: 0.25rem;
          font-family: 'Courier New', monospace;
          font-size: 0.9em;
        }
        .rich-text-editor .ql-editor pre code {
          background: transparent;
          padding: 0;
        }
        .rich-text-editor .ql-toolbar .ql-stroke { stroke: #374151; }
        .rich-text-editor .ql-toolbar .ql-fill { fill: #374151; }
        .rich-text-editor .ql-toolbar button:hover,
        .rich-text-editor .ql-toolbar button.ql-active { color: #2563eb; }
        .rich-text-editor .ql-toolbar button:hover .ql-stroke,
        .rich-text-editor .ql-toolbar button.ql-active .ql-stroke { stroke: #2563eb; }
        .rich-text-editor .ql-toolbar button:hover .ql-fill,
        .rich-text-editor .ql-toolbar button.ql-active .ql-fill { fill: #2563eb; }
      `}</style>
    </div>
  )
}

export default RichTextEditor
