import { Card, CardContent, Typography, Avatar, Grid } from "@mui/material";
import { DepartmentsType } from "../../../lib/types/Departments";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

export default function DepartmentInfoCard({
  department,
}: {
  department: DepartmentsType;
}) {
  const { t } = useT();
  const { columns, detail } = t.organization;
  const { fields } = t.users.form;
  return (
    <Card sx={{ borderRadius: 4, padding: 3 }}>
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
        {detail.infoTitle}
      </Typography>

      <Typography sx={{ color: "text.secondary", mb: 4 }}>
        {formatText(detail.summary, { department: department.department.toLowerCase() })}
      </Typography>

      <CardContent sx={{ padding: 0 }}>
        <Grid container spacing={4}>
          {/* Department */}
          <Grid item xs={12} sm={4}>
            <Typography variant="body2" color="text.secondary">
              {fields.department}
            </Typography>
            <Typography fontWeight={500}>{department.department}</Typography>
          </Grid>

          {/* Manager */}
          <Grid item xs={12} sm={4}>
            <Typography variant="body2" color="text.secondary">
              {columns.manager}
            </Typography>

            <Grid container alignItems="center" spacing={2} sx={{ mt: 0.5 }}>
              <Grid item>
                <Avatar
                  sx={{
                    width: 30,
                    height: 30,
                    bgcolor: "#e0e7ff",
                    color: "#4f46e5",
                    fontSize: 14,
                  }}
                >
                  {department?.manager_name?.charAt(0) || ""}
                </Avatar>
              </Grid>
              <Grid item>
                <Typography fontWeight={500}>
                  {department?.manager_name || "-"}
                </Typography>
              </Grid>
            </Grid>
          </Grid>

          {/* Manager ID */}
          <Grid item xs={12} sm={4}>
            <Typography variant="body2" color="text.secondary">
              {columns.managerId}
            </Typography>
            <Typography fontWeight={500}>
              {department?.manager_code || "-"}
            </Typography>
          </Grid>

          {/* Branch */}
          <Grid item xs={12} sm={4}>
            <Typography variant="body2" color="text.secondary">
              {fields.branch}
            </Typography>
            <Typography fontWeight={500}>{department?.branch || ""}</Typography>
          </Grid>

          {/* Member Count */}
          <Grid item xs={12} sm={4}>
            <Typography variant="body2" color="text.secondary">
              {columns.memberCount}
            </Typography>
            <Typography fontWeight={500}>
              {department?.member_count || "0"}
            </Typography>
          </Grid>

          {/* Create Date */}
          <Grid item xs={12} sm={4}>
            <Typography variant="body2" color="text.secondary">
              {columns.createDate}
            </Typography>
            <Typography fontWeight={500}>
              {
                new Date(department?.created_at || "")
                  .toISOString()
                  .split("T")[0]
              }
            </Typography>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
}
