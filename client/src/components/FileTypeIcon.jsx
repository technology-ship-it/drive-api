// Coloured icon for a Drive file, based on its type.
import { FileIcon, FolderIcon } from './Icons.jsx';
import { fileKind, KIND_STYLES } from '../utils/fileTypes.js';

export default function FileTypeIcon({ mimeType, size = 18, boxed = false }) {
  const kind = fileKind(mimeType);
  const Icon = kind === 'folder' ? FolderIcon : FileIcon;
  const [textClass, bgClass] = KIND_STYLES[kind].split(' ');

  if (!boxed) return <Icon width={size} height={size} className={`shrink-0 ${textClass}`} />;

  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-lg p-2.5 ${textClass} ${bgClass}`}>
      <Icon width={size} height={size} />
    </span>
  );
}
