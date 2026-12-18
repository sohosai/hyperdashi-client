export interface Item {
  id: string
  name: string
  label_id: string
  model_number?: string
  remarks?: string
  purchase_year?: number
  purchase_amount?: number
  durability_years?: number
  is_depreciation_target?: boolean
  connection_names?: string[]
  cable_color_pattern?: string[]
  storage_location?: string
  container_id?: string
  storage_type: string
  is_on_loan?: boolean
  qr_code_type?: 'qr' | 'barcode' | 'none'
  is_disposed?: boolean
  image_url?: string
  created_at: string
  updated_at: string
}
type NullableField = 'model_number' | 'remarks' | 'purchase_year' | 'purchase_amount' | 'durability_years'
  | 'storage_location' | 'container_id' | 'image_url'
export type ItemPayload = Omit<Item, 'id' | 'created_at' | 'updated_at' | NullableField> & {
  [K in NullableField]?: Item[K] | null
}

export interface Container {
  id: string;
  name: string;
  location?: string;
  description?: string;
  image_url?: string;
  is_disposed: boolean;
  created_at: string;
  updated_at: string;
  item_count?: number;
}

export interface Loan {
  id: number
  item_id: string
  student_number: string
  student_name: string
  organization?: string
  loan_date: string
  return_date?: string
  remarks?: string
  created_at: string
  updated_at: string
  item_name?: string
  item_label_id?: string
  item?: Item
}

export interface ApiResponse<T> {
  data: T
  status: number
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  per_page: number
  total_pages: number
}

export interface CableColor {
  id: number
  name: string
  hex_code: string
  created_at: string
  updated_at: string
}

export interface Connector {
  id: number
  name: string
  description?: string
  created_at: string
  updated_at: string
}

export interface Tag {
  id: number
  name: string
  color: string
  description?: string
  created_at: string
  updated_at: string
}

export interface ApiError {
  message: string
  status: number
  errors?: Record<string, string[]>
}
