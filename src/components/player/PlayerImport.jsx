import { ExcelFormatModal, ExcelImportModal } from "../ExcelTransfer";
import {
  downloadImportTemplate,
  getImportFormat,
  importPlayers,
} from "../../api/playerApi";

/** "File format" button of Player Management. */
export function PlayerFormatModal({ onClose }) {
  return (
    <ExcelFormatModal
      noun="players"
      getFormat={getImportFormat}
      downloadTemplate={downloadImportTemplate}
      templateName="player-import-format.xlsx"
      onClose={onClose}
    />
  );
}

/** "Import player" button of Player Management. */
export function PlayerImportModal({ auction, onClose, onImported }) {
  return (
    <ExcelImportModal
      noun="players"
      maxRows={500}
      auction={auction}
      importFn={importPlayers}
      downloadTemplate={downloadImportTemplate}
      templateName="player-import-format.xlsx"
      onClose={onClose}
      onImported={onImported}
    />
  );
}
