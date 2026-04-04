# Role-Based Incident Action Triggers - Implementation Guide

## Overview
This implementation adds streamlined, role-based action triggers to incident cards in CrisisMesh AI, reducing cognitive load and time required for admins and responders to act on critical information.

## Architecture

### 1. Core Hook: `useIncidentActions.ts`
**Location:** `src/hooks/useIncidentActions.ts`

Centralized business logic for handling incident actions with role-based permissions:
- **Admin**: Assign, Edit, Resolve
- **Responder**: Resolve
- **User**: View only

**Key Functions:**
- `getActions()` - Returns array of available actions based on user role
- `getAvailableResponders()` - Filters responders excluding offline and already assigned
- `assignToResponder()` - Handles responder assignment with toast feedback

### 2. Mobile Component: `IncidentActionDrawer.tsx`
**Location:** `src/components/IncidentActionDrawer.tsx`

Bottom-up slide-in drawer for mobile devices triggered by tapping the 3-dot icon:
- Smooth entrance animation using Framer Motion
- Dynamic action list based on user role
- **Assign Submenu**: Transitions to responder selection list with back button
- Status indicators showing responder availability (Active/On Break/Offline)
- Draggable handle for better UX

### 3. Desktop Component: `IncidentContextMenu.tsx`
**Location:** `src/components/IncidentContextMenu.tsx`

Right-click context menu for desktop users:
- Positioned intelligently to stay within viewport
- Submenu for responder assignment
- Keyboard-friendly interactions
- Auto-closes on backdrop click or selection

### 4. Dashboard Integration
**Location:** `src/components/Dashboard.tsx`

Updates to incident cards:
- Replaced old Menu component with role-based action system
- 3-dot button triggers:
  - Mobile: Opens bottom drawer
  - Desktop: Shows on hover, right-click opens context menu
- Maintains existing edit dialog for full incident editing
- Responsive behavior for different screen sizes

## Role-Based Permissions

### Admin
- ✅ **Assign**: Assign incident to available responders
- ✅ **Edit**: Modify incident details
- ✅ **Resolve**: Mark incident as completed

### Responder
- ✅ **Resolve**: Mark assigned incidents as completed
- ❌ Cannot assign to others

### User (Viewer)
- ✅ **View Details**: See full incident information
- ❌ Cannot take any actions

## User Flows

### Mobile Flow (Drawer)
1. User taps 3-dot icon on incident card
2. Bottom drawer slides up with available actions
3. User selects action:
   - **Edit**: Drawer closes, edit dialog opens
   - **Assign** (admin): Submenu shows responder list
   - **Resolve**: Confirms and closes with toast notification
   - **View Details**: Navigates to detail view

### Desktop Flow (Context Menu)
1. User right-clicks incident card
2. Context menu appears at cursor position
3. Same actions and submenu behavior as mobile
4. Menu intelligently positions to avoid viewport edges

## Visual Feedback

### Toast Notifications
- Success: "Incident assigned to [Responder Name]"
- Success: "Incident #REQ-XXXX marked as resolved"
- Error: "Failed to assign/resolve incident"

### Status Indicators
- **Active** (green dot): Responder is actively available
- **On Break** (yellow dot): Responder temporarily unavailable
- **Offline** (grayed out): Responder cannot be assigned

## Interaction Details

### Assign Action
1. Click "Assign" opens responder submenu
2. Responder list shows:
   - Profile icon with person badge
   - Responder name and current status
   - Availability indicator dot
3. Click responder name to assign
4. Incident status changes to "Assigned"
5. Toast confirms assignment

### Edit Action
- Opens existing edit dialog for full modification capability

### Resolve Action
- Immediate action without confirmation (quick action for field responders)
- Changes status to "Completed"
- Toast notification confirms

## Responsive Design

### Mobile (< 640px)
- Action drawer only (no context menu)
- Full-width drawer with handle for easy dismissal
- Responder list scrollable if many available

### Tablet/Desktop (≥ 640px)
- 3-dot button with hover effect
- Right-click opens context menu
- Compact submenu for responder selection

## Technical Highlights

✨ **Performance**
- Hook memoization for efficient re-renders
- Efficient filtering of available responders
- Smooth animations with Framer Motion

✨ **Accessibility**
- Semantic HTML structure
- Icon + text labels for clarity
- Keyboard navigation support in context menu
- ARIA roles for interactive elements

✨ **State Management**
- Local component state for drawer/menu visibility
- Firebase integration for persistence
- Real-time updates via existing onSnapshot listeners

## Files Modified

1. **Dashboard.tsx**
   - Added drawer and context menu state
   - Added event handlers for drawer/menu triggers
   - Updated incident card header with new action button
   - Integrated new components

2. **New Files Created**
   - `useIncidentActions.ts` - Business logic hook
   - `IncidentActionDrawer.tsx` - Mobile drawer component
   - `IncidentContextMenu.tsx` - Desktop context menu component

## Future Enhancements

- Bulk actions (select multiple incidents)
- Action history/audit log
- Responder workload distribution algorithm
- Real-time assignment notifications via WebSocket
- Incident detail modal view
- Advanced filtering and sorting options
