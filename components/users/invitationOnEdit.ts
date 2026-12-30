/**
 * Whether saving the Edit User form sends a new invitation email. The API
 * sends one when the user's invitation is still pending and the email is
 * changed (it compares the email exactly as sent). The email itself is sent
 * in the background, so the form can only say it is on its way.
 *
 * The API also sends one when a pending transfer from another company gets a
 * new role, department, level, position or employee code; the list does not
 * say which pending users are transfers, so that case keeps the plain message.
 */
export function sendsInvitationOnEdit(status: string | undefined, oldEmail: string, newEmail: string): boolean {
  return status === "Pending" && newEmail !== oldEmail;
}
