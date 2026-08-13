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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      institution_campuses: {
        Row: {
          created_at: string
          id: string
          institution_id: string
          location: string | null
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          institution_id: string
          location?: string | null
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          institution_id?: string
          location?: string | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_campuses_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_cohorts: {
        Row: {
          academic_year: string | null
          created_at: string
          department_id: string | null
          id: string
          institution_id: string
          name: string
        }
        Insert: {
          academic_year?: string | null
          created_at?: string
          department_id?: string | null
          id?: string
          institution_id: string
          name: string
        }
        Update: {
          academic_year?: string | null
          created_at?: string
          department_id?: string | null
          id?: string
          institution_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_cohorts_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "institution_departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_cohorts_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_departments: {
        Row: {
          campus_id: string | null
          created_at: string
          id: string
          institution_id: string
          name: string
        }
        Insert: {
          campus_id?: string | null
          created_at?: string
          id?: string
          institution_id: string
          name: string
        }
        Update: {
          campus_id?: string | null
          created_at?: string
          id?: string
          institution_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_departments_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "institution_campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_departments_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_invitations: {
        Row: {
          accepted_at: string | null
          cohort_id: string | null
          created_at: string
          created_by: string | null
          email: string
          expires_at: string
          id: string
          institution_id: string
          role: Database["public"]["Enums"]["institution_role"]
          token: string
        }
        Insert: {
          accepted_at?: string | null
          cohort_id?: string | null
          created_at?: string
          created_by?: string | null
          email: string
          expires_at?: string
          id?: string
          institution_id: string
          role?: Database["public"]["Enums"]["institution_role"]
          token?: string
        }
        Update: {
          accepted_at?: string | null
          cohort_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string
          expires_at?: string
          id?: string
          institution_id?: string
          role?: Database["public"]["Enums"]["institution_role"]
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_invitations_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "institution_cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_invitations_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_members: {
        Row: {
          campus_id: string | null
          cohort_id: string | null
          created_at: string
          department_id: string | null
          id: string
          institution_id: string
          role: Database["public"]["Enums"]["institution_role"]
          status: Database["public"]["Enums"]["user_status"]
          user_id: string
        }
        Insert: {
          campus_id?: string | null
          cohort_id?: string | null
          created_at?: string
          department_id?: string | null
          id?: string
          institution_id: string
          role?: Database["public"]["Enums"]["institution_role"]
          status?: Database["public"]["Enums"]["user_status"]
          user_id: string
        }
        Update: {
          campus_id?: string | null
          cohort_id?: string | null
          created_at?: string
          department_id?: string | null
          id?: string
          institution_id?: string
          role?: Database["public"]["Enums"]["institution_role"]
          status?: Database["public"]["Enums"]["user_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_member_campus"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "institution_campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_member_cohort"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "institution_cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_member_department"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "institution_departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_members_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institutions: {
        Row: {
          address: string | null
          ai_config: Json
          brand_primary: string | null
          brand_secondary: string | null
          contact_email: string | null
          contact_phone: string | null
          country: string | null
          created_at: string
          created_by: string | null
          id: string
          institution_id: string | null
          license_expires_at: string | null
          license_seats: number
          logo_url: string | null
          name: string
          plan: Database["public"]["Enums"]["plan_tier"]
          region: string | null
          status: Database["public"]["Enums"]["institution_status"]
          type: Database["public"]["Enums"]["institution_type"]
          updated_at: string
          website: string | null
        }
        Insert: {
          address?: string | null
          ai_config?: Json
          brand_primary?: string | null
          brand_secondary?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          institution_id?: string | null
          license_expires_at?: string | null
          license_seats?: number
          logo_url?: string | null
          name: string
          plan?: Database["public"]["Enums"]["plan_tier"]
          region?: string | null
          status?: Database["public"]["Enums"]["institution_status"]
          type?: Database["public"]["Enums"]["institution_type"]
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          ai_config?: Json
          brand_primary?: string | null
          brand_secondary?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          institution_id?: string | null
          license_expires_at?: string | null
          license_seats?: number
          logo_url?: string | null
          name?: string
          plan?: Database["public"]["Enums"]["plan_tier"]
          region?: string | null
          status?: Database["public"]["Enums"]["institution_status"]
          type?: Database["public"]["Enums"]["institution_type"]
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type"]
          adesua_id: string
          bio: string | null
          career_interests: string[]
          created_at: string
          email: string | null
          goals: string[]
          id: string
          institution_name: string
          language: string
          last_seen: string
          level: Database["public"]["Enums"]["learning_level"]
          name: string
          online: boolean
          photo_url: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          skills: string[]
          status: Database["public"]["Enums"]["user_status"]
          updated_at: string
        }
        Insert: {
          account_type?: Database["public"]["Enums"]["account_type"]
          adesua_id: string
          bio?: string | null
          career_interests?: string[]
          created_at?: string
          email?: string | null
          goals?: string[]
          id: string
          institution_name?: string
          language?: string
          last_seen?: string
          level?: Database["public"]["Enums"]["learning_level"]
          name?: string
          online?: boolean
          photo_url?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          skills?: string[]
          status?: Database["public"]["Enums"]["user_status"]
          updated_at?: string
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type"]
          adesua_id?: string
          bio?: string | null
          career_interests?: string[]
          created_at?: string
          email?: string | null
          goals?: string[]
          id?: string
          institution_name?: string
          language?: string
          last_seen?: string
          level?: Database["public"]["Enums"]["learning_level"]
          name?: string
          online?: boolean
          photo_url?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          skills?: string[]
          status?: Database["public"]["Enums"]["user_status"]
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_adesua_id: { Args: never; Returns: string }
      generate_institution_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
      is_approved: { Args: never; Returns: boolean }
      is_institution_admin: {
        Args: { _institution_id: string }
        Returns: boolean
      }
      is_institution_member: {
        Args: { _institution_id: string }
        Returns: boolean
      }
    }
    Enums: {
      account_type: "individual" | "institution" | "admin"
      app_role: "admin" | "moderator" | "user"
      institution_role:
        | "institution_admin"
        | "institution_staff"
        | "institution_learner"
      institution_status: "pending" | "approved" | "suspended" | "rejected"
      institution_type:
        | "school"
        | "college"
        | "university"
        | "tvet"
        | "apprenticeship"
        | "government_agency"
        | "ngo"
        | "corporate"
      learning_level: "JHS" | "SHS" | "Tertiary" | "Professional"
      plan_tier: "none" | "basic" | "growth" | "pro"
      user_status:
        | "pending"
        | "info_requested"
        | "approved"
        | "rejected"
        | "suspended"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      account_type: ["individual", "institution", "admin"],
      app_role: ["admin", "moderator", "user"],
      institution_role: [
        "institution_admin",
        "institution_staff",
        "institution_learner",
      ],
      institution_status: ["pending", "approved", "suspended", "rejected"],
      institution_type: [
        "school",
        "college",
        "university",
        "tvet",
        "apprenticeship",
        "government_agency",
        "ngo",
        "corporate",
      ],
      learning_level: ["JHS", "SHS", "Tertiary", "Professional"],
      plan_tier: ["none", "basic", "growth", "pro"],
      user_status: [
        "pending",
        "info_requested",
        "approved",
        "rejected",
        "suspended",
      ],
    },
  },
} as const
