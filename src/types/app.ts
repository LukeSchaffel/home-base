import type { Tables, TablesInsert, TablesUpdate, Enums } from './database'

// ── Profiles ──
export type Profile = Tables<'profiles'>
export type ProfileUpdate = TablesUpdate<'profiles'>

// ── Households ──
export type Household = Tables<'households'>
export type HouseholdInsert = TablesInsert<'households'>
export type HouseholdMember = Tables<'household_members'>
export type HouseholdRole = Enums<'household_role'>

// ── Supplies ──
export type Supply = Tables<'supplies'>
export type SupplyInsert = TablesInsert<'supplies'>
export type SupplyUpdate = TablesUpdate<'supplies'>
export type SupplyStatus = Enums<'supply_status'>
export type SupplyCategory = Tables<'supply_categories'>

// ── Announcements ──
export type Announcement = Tables<'announcements'>
export type AnnouncementInsert = TablesInsert<'announcements'>

// ── Invites ──
export type HouseholdInvite = Tables<'household_invites'>
export type HouseholdInviteInsert = TablesInsert<'household_invites'>
export type InviteStatus = Enums<'invite_status'>

// ── Shopping ──
export type ShoppingList = Tables<'shopping_lists'>
export type ShoppingListInsert = TablesInsert<'shopping_lists'>
export type ShoppingListItem = Tables<'shopping_list_items'>
export type ShoppingListItemInsert = TablesInsert<'shopping_list_items'>

// ── Tasks ──
export type Task = Tables<'tasks'>
export type TaskInsert = TablesInsert<'tasks'>
export type TaskUpdate = TablesUpdate<'tasks'>
export type TaskAssignment = Tables<'task_assignments'>
export type TaskAssignmentInsert = TablesInsert<'task_assignments'>
export type TaskCompletion = Tables<'task_completions'>
export type TaskCompletionInsert = TablesInsert<'task_completions'>
