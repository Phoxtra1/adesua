export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      account_attempt_limits: {
        Row: {
          attempts: number
          key: string
          started_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          key: string
          started_at?: string
        }
        Update: {
          attempts?: number
          key?: string
          started_at?: string
        }
        Relationships: []
      }
      account_tombstones: {
        Row: {
          adesua_id: string
          deleted_at: string
        }
        ComputedFields: never
        Insert: {
          adesua_id: string
          deleted_at?: string
        }
        Update: {
          adesua_id?: string
          deleted_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          target: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          target?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          target?: string | null
        }
        Relationships: []
      }
      books: {
        Row: {
          access: string
          author: string
          category: string
          cover_url: string | null
          created_at: string
          custom_apply_solve: string | null
          custom_leadership_scenario: string | null
          custom_reflection: string | null
          description: string
          dipa_notes: string | null
          external_url: string | null
          file_path: string | null
          id: string
          kind: string
          lesson_source: Json | null
          lessons: NonNullable<Json>
          level: string
          manifest: Json | null
          objectives: string | null
          price: number | null
          raw_content: string | null
          source_sections: Json | null
          status: string
          subject_tag: string | null
          title: string
          updated_at: string
          versions: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          access?: string
          author?: string
          category?: string
          cover_url?: string | null
          created_at?: string
          custom_apply_solve?: string | null
          custom_leadership_scenario?: string | null
          custom_reflection?: string | null
          description?: string
          dipa_notes?: string | null
          external_url?: string | null
          file_path?: string | null
          id: string
          kind?: string
          lesson_source?: Json | null
          lessons?: NonNullable<Json>
          level?: string
          manifest?: Json | null
          objectives?: string | null
          price?: number | null
          raw_content?: string | null
          source_sections?: Json | null
          status?: string
          subject_tag?: string | null
          title: string
          updated_at?: string
          versions?: NonNullable<Json>
        }
        Update: {
          access?: string
          author?: string
          category?: string
          cover_url?: string | null
          created_at?: string
          custom_apply_solve?: string | null
          custom_leadership_scenario?: string | null
          custom_reflection?: string | null
          description?: string
          dipa_notes?: string | null
          external_url?: string | null
          file_path?: string | null
          id?: string
          kind?: string
          lesson_source?: Json | null
          lessons?: NonNullable<Json>
          level?: string
          manifest?: Json | null
          objectives?: string | null
          price?: number | null
          raw_content?: string | null
          source_sections?: Json | null
          status?: string
          subject_tag?: string | null
          title?: string
          updated_at?: string
          versions?: NonNullable<Json>
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          from_user_id: string | null
          id: string
          kind: string
          needs_response: boolean
          read: boolean
          response: Json | null
          title: string
          to_admin: boolean
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          from_user_id?: string | null
          id?: string
          kind?: string
          needs_response?: boolean
          read?: boolean
          response?: Json | null
          title: string
          to_admin?: boolean
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          from_user_id?: string | null
          id?: string
          kind?: string
          needs_response?: boolean
          read?: boolean
          response?: Json | null
          title?: string
          to_admin?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_type: string
          adesua_id: string
          created_at: string
          email: string | null
          id: string
          institution_name: string
          level: string
          name: string
          plan: string
          recovery_code: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_type?: string
          adesua_id: string
          created_at?: string
          email?: string | null
          id: string
          institution_name?: string
          level?: string
          name?: string
          plan?: string
          recovery_code?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          account_type?: string
          adesua_id?: string
          created_at?: string
          email?: string | null
          id?: string
          institution_name?: string
          level?: string
          name?: string
          plan?: string
          recovery_code?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      consume_account_attempt: { Args: { _key: string }; Returns: boolean }
      generate_adesua_id: { Args: Record<PropertyKey, never>; Returns: string }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
