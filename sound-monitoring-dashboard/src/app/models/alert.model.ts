export interface AlertMessage {
    subscriber_id: string;
    msg_type: string;
    message: string;
    timestamp?: string; // Dashboard received time
}
