import { ExcelFormatModal, ExcelImportModal } from "../ExcelTransfer";
import {
  downloadTeamImportTemplate,
  getTeamImportFormat,
  importTeams,
} from "../../api/teamApi";

/** "File format" button of Team Management. */
export function TeamFormatModal({ onClose }) {
  return (
    <ExcelFormatModal
      noun="teams"
      getFormat={getTeamImportFormat}
      downloadTemplate={downloadTeamImportTemplate}
      templateName="team-import-format.xlsx"
      onClose={onClose}
    />
  );
}

/** "Import team" button of Team Management. */
export function TeamImportModal({ auction, onClose, onImported }) {
  return (
    <ExcelImportModal
      noun="teams"
      maxRows={100}
      auction={auction}
      importFn={importTeams}
      downloadTemplate={downloadTeamImportTemplate}
      templateName="team-import-format.xlsx"
      onClose={onClose}
      onImported={onImported}
    />
  );
}
