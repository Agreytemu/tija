/*
 * From Uiverse.io by NouvelleTechno - https://uiverse.io/NouvelleTechno/bright-cow-83
 * MIT License, Copyright (c) NouvelleTechno (Benoit Gambier)
 */

import { LogOut } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export default function LogoutConfirmDialog({ open, onOpenChange, onConfirm }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tija-logout-dialog" showCloseButton={false}>
        <div className="tija-logout-card">
          <DialogHeader className="tija-logout-header">
            <DialogTitle className="tija-logout-title">Log out of TIJA?</DialogTitle>
            <DialogDescription className="tija-logout-description">
              Logging out will end your TIJA session on this device and return you to the login page.
              Your business records will remain saved, and you can sign in again whenever you are ready.
            </DialogDescription>
          </DialogHeader>
          <div className="tija-logout-actions">
            <button type="button" className="tija-logout-cancel" onClick={() => onOpenChange(false)}>
              Stay signed in
            </button>
            <button type="button" className="tija-logout-confirm" onClick={onConfirm}>
              <LogOut size={16} />
              Log out
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
