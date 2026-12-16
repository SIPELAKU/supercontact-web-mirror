"use client";

import { Plus } from "lucide-react";
import { Button } from "@mui/material";
import { useState } from "react";
import { AddMembersModal }from "@/components/organization";
import { useT } from "@/lib/hooks/useT";

export default function AddMemberButton() {
  const text = useT().t.organization.members;
  const [open, setOpen] = useState<boolean>(false);

  const handleOpen = () => setOpen(true);

  return (  
    <div>
      <Button
        variant="contained"
        onClick={handleOpen}
        className="bg-[#5479EE]! capitalize! hover:bg-[#5479EE]/80!"
      >
        <Plus size={14} className="mr-2 h-3 w-4" /> {text.add}
      </Button>

        <AddMembersModal open={open} setOpen={setOpen} />

    </div>
  );
}
