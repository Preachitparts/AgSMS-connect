
'use server';

/**
 * @fileOverview A flow for managing Firebase Authentication users.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { adminDb } from '@/lib/firebase-admin';
import * as admin from 'firebase-admin';

// Input/Output Schemas
const UserListInputSchema = z.object({});
const UserListOutputSchema = z.array(z.object({
    uid: z.string(),
    email: z.string(),
    role: z.string(),
    disabled: z.boolean(),
    createdAt: z.string(),
}));

const CreateUserInputSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
    role: z.enum(['Admin', 'Editor', 'Viewer']),
});
const CreateUserOutputSchema = z.object({
    uid: z.string(),
    email: z.string(),
    role: z.string(),
});

const UpdateUserInputSchema = z.object({
    uid: z.string(),
    role: z.enum(['Admin', 'Editor', 'Viewer']).optional(),
    disabled: z.boolean().optional(),
});
const UpdateUserOutputSchema = z.boolean();

const DeleteUserInputSchema = z.string(); // UID
const DeleteUserOutputSchema = z.boolean();


// Helper to get role from custom claims
async function getRole(user: admin.auth.UserRecord): Promise<string> {
    return user.customClaims?.['role'] || 'Viewer';
}

// List Users Flow
async function listUsers(): Promise<z.infer<typeof UserListOutputSchema>> {
    try {
        const userRecords = await admin.auth().listUsers();
        const users = await Promise.all(userRecords.users.map(async (user) => ({
            uid: user.uid,
            email: user.email || '',
            role: await getRole(user),
            disabled: user.disabled,
            createdAt: user.metadata.creationTime,
        })));
        return users;
    } catch (error: any) {
        console.error("Error listing users:", error);
        throw new Error(`Failed to list users: ${error.message}`);
    }
}

// Create User Flow
async function createUser(input: z.infer<typeof CreateUserInputSchema>): Promise<z.infer<typeof CreateUserOutputSchema>> {
     try {
        const userRecord = await admin.auth().createUser({
            email: input.email,
            password: input.password,
        });
        await admin.auth().setCustomUserClaims(userRecord.uid, { role: input.role });
        return {
            uid: userRecord.uid,
            email: userRecord.email || '',
            role: input.role,
        };
    } catch (error: any) {
        console.error("Error creating user:", error);
        throw new Error(`Failed to create user: ${error.message}`);
    }
}

// Update User Flow
async function updateUser(input: z.infer<typeof UpdateUserInputSchema>): Promise<boolean> {
     try {
        const { uid, ...updates } = input;
        
        // Update custom claims (role)
        if (updates.role) {
             await admin.auth().setCustomUserClaims(uid, { role: updates.role });
        }

        // Update other properties (disabled status)
        const userUpdate: Partial<admin.auth.UpdateRequest> = {};
        if (updates.disabled !== undefined) {
            userUpdate.disabled = updates.disabled;
        }

        if (Object.keys(userUpdate).length > 0) {
            await admin.auth().updateUser(uid, userUpdate);
        }

        return true;
    } catch (error: any) {
        console.error("Error updating user:", error);
        throw new Error(`Failed to update user: ${error.message}`);
    }
}

// Delete User Flow
async function deleteUser(uid: string): Promise<boolean> {
    try {
        await admin.auth().deleteUser(uid);
        return true;
    } catch (error: any) {
        console.error("Error deleting user:", error);
        throw new Error(`Failed to delete user: ${error.message}`);
    }
}


// Define and export flows
export const listUsersFlow = ai.defineFlow(
  {
    name: 'listUsersFlow',
    inputSchema: UserListInputSchema,
    outputSchema: UserListOutputSchema,
  },
  listUsers
);

export const createUserFlow = ai.defineFlow(
  {
    name: 'createUserFlow',
    inputSchema: CreateUserInputSchema,
    outputSchema: CreateUserOutputSchema,
  },
  createUser
);

export const updateUserFlow = ai.defineFlow(
  {
    name: 'updateUserFlow',
    inputSchema: UpdateUserInputSchema,
    outputSchema: UpdateUserOutputSchema,
  },
  updateUser
);

export const deleteUserFlow = ai.defineFlow(
  {
    name: 'deleteUserFlow',
    inputSchema: DeleteUserInputSchema,
    outputSchema: DeleteUserOutputSchema,
  },
  deleteUser
);
