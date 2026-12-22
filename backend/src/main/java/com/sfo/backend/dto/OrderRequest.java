package com.sfo.backend.dto;

import com.sfo.backend.model.OrderStatus;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrderRequest {

    private String trackingCode;

    @NotBlank(message = "Customer name is required")
    private String customerName;

    @NotBlank(message = "Customer email is required")
    @Email(message = "Invalid customer email format")
    private String customerEmail;

    @NotBlank(message = "Delivery address is required")
    private String address;

    @NotNull(message = "Latitude is required")
    @DecimalMin(value = "-90.0", message = "Latitude must be >= -90")
    @DecimalMax(value = "90.0", message = "Latitude must be <= 90")
    private Double latitude;

    @NotNull(message = "Longitude is required")
    @DecimalMin(value = "-180.0", message = "Longitude must be >= -180")
    @DecimalMax(value = "180.0", message = "Longitude must be <= 180")
    private Double longitude;

    @NotNull(message = "Weight is required")
    @Positive(message = "Weight must be positive")
    private Double weight;

    @NotNull(message = "Volume is required")
    @Positive(message = "Volume must be positive")
    private Double volume;

    @NotNull(message = "Order value is required")
    @PositiveOrZero(message = "Value must be >= 0")
    private Double value;

    @NotNull(message = "Late penalty is required")
    @PositiveOrZero(message = "Penalty must be >= 0")
    private Double penalty;

    @NotBlank(message = "Due-by deadline is required")
    private String dueBy;

    private OrderStatus status = OrderStatus.PENDING;

    private String assignedVehicleId;

    private String assignedDriverId;

    private String otp;
}
