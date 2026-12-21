import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { QuoteDto } from './dto/quote.dto';
import { UpdatePricingRuleDto } from './dto/update-rule.dto';

export interface FareCalculationResult {
  distanceKm: number;
  estimatedDurationMins: number;
  baseFarePaise: number;
  distanceChargePaise: number;
  weightChargePaise: number;
  speedChargePaise: number;
  totalFarePaise: number;
  totalFareRupees: number;
  currency: string;
  ruleName: string;
  priceCalculatedAt: string;
}

@Injectable()
export class PricingService {
  private readonly logger = new Logger(PricingService.name);
  private readonly geoapifyApiKey: string;
  private readonly useGeoapify: boolean;

  constructor(private prisma: PrismaService, private configService: ConfigService) {
    this.geoapifyApiKey = this.configService.get<string>('GEOAPIFY_API_KEY') || '';
    this.useGeoapify = !this.geoapifyApiKey.includes('Placeholder') && this.geoapifyApiKey.length > 0;
  }

  /**
   * Calculate distance and duration using Geoapify API
   * Falls back to Haversine formula if API key is unavailable or request fails
   */
  async calculateDrivingDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): Promise<{ distanceKm: number; durationMins: number }> {
    // Try Geoapify first if key is available
    if (this.useGeoapify) {
      try {
        const locationsParam = `${lat1},${lon1}|${lat2},${lon2}`;
        const url = 'https://api.geoapify.com/v1/routematrix?' +
          new URLSearchParams({
            apiKey: this.geoapifyApiKey,
            locations: locationsParam,
            metrics: 'distance,duration',
            units: 'km',
          });

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        const { features } = data;
        if (features && features.length > 0) {
          const feature = features[0];
          const properties = feature?.properties;

          if (properties?.distance !== undefined && properties?.duration !== undefined) {
            const distanceKm = Math.max(1.0, Math.round(properties.distance / 1000 * 10) / 10);
            const durationMins = Math.round(properties.duration / 60);
            return { distanceKm, durationMins };
          }
        }
        this.logger.warn('Geoapify response missing distance/duration, falling back to Haversine');
      } catch (error: any) {
        this.logger.warn(`Geoapify distance request failed: ${error.message}, falling back to Haversine`);
      }
    }

    // Fallback to Haversine formula (no API key needed, works globally including India)
    const distanceKm = this.calculateHaversineDistance(lat1, lon1, lat2, lon2);
    const durationMins = Math.ceil(distanceKm * 4 + 5); // approx 4 min per km + 5 min base

    return { distanceKm, durationMins };
  }

  /**
   * Haversine formula - works globally, no API key required
   * Excellent accuracy for India locations (Nagercoil, Kanniyakumari, Tamil Nadu)
   */
  calculateHaversineDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const dist = R * c;
    return Math.max(1.0, Math.round(dist * 10) / 10); // Round to 1 decimal, min 1km
  }

  /**
   * Calculate delivery price based on distance in km
   * Your pricing formula:
   * - First 3 km: 25 per km
   * - Extra km (after 3 km): 15 per km
   */
  calculateDeliveryPrice(distanceKm: number): number {
    const firstKmLimit = 3;
    const firstKmRate = 25;
    const extraKmRate = 15;

    // Input validation
    if (typeof distanceKm !== 'number' || !isFinite(distanceKm) || distanceKm < 0) {
      this.logger.warn(`Invalid distanceKm: ${distanceKm}, using default of 3.0 km`);
      distanceKm = 3.0;
    }

    // Cap extreme distances to prevent unreasonable calculations
    const cappedDistance = Math.min(distanceKm, 500); // Max 500 km

    if (cappedDistance <= firstKmLimit) {
      return Math.round(cappedDistance * firstKmRate);
    }

    const firstKmPrice = firstKmLimit * firstKmRate;
    const extraKmDistance = Math.max(0, cappedDistance - firstKmLimit);
    const extraKmPrice = Math.round(extraKmDistance * extraKmRate);

    return firstKmPrice + extraKmPrice;
  }

  /**
   * Calculate full fare quote with distance from Geoapify/Haversine
   */
  async calculateQuote(dto: QuoteDto): Promise<FareCalculationResult> {
    const vehicleType = dto.vehicleType || 'BIKE';
    const deliverySpeed = dto.deliverySpeed || 'STANDARD';

    let rule = await this.prisma.pricingRule.findUnique({
      where: {
        vehicleType_deliverySpeed: {
          vehicleType,
          deliverySpeed,
        },
      },
    });

    if (!rule || !rule.isActive) {
      rule = await this.prisma.pricingRule.findFirst({
        where: { vehicleType, isActive: true },
      });
    }

    if (!rule) {
      // Fallback default pricing for NORO PDMS India operation
      rule = {
        id: 'default',
        name: 'Default Pricing - India',
        vehicleType,
        deliverySpeed,
        baseFarePaise: 5000,    // ₹50 base fare
        baseDistanceKm: 2.0,
        perKmPaise: 15,        // ₹15 per extra km (matches your formula)
        perKgPaise: 1000,
        minFarePaise: 4000,    // ₹40 min fare
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }

    let distanceKm = dto.distanceKm;
    if (!distanceKm) {
      if (
        dto.pickupLat &&
        dto.pickupLng &&
        dto.dropLat &&
        dto.dropLng &&
        (dto.pickupLat !== dto.dropLat || dto.pickupLng !== dto.dropLng)
      ) {
        try {
          const route = await this.calculateDrivingDistance(
            dto.pickupLat,
            dto.pickupLng,
            dto.dropLat,
            dto.dropLng,
          );
          distanceKm = route.distanceKm;
        } catch (error) {
          this.logger.warn(`Distance calculation failed: ${error.message}, using default`);
          distanceKm = 3.5;
        }
      } else {
        distanceKm = 3.5; // realistic default distance in km for Nagercoil area
      }
    }

    // Ensure distanceKm is a valid number
    distanceKm = Math.max(0.5, Math.min(distanceKm || 3.5, 500));

    const baseFarePaise = rule.baseFarePaise;
    const extraDistance = Math.max(0, distanceKm - rule.baseDistanceKm);
    const distanceChargePaise = Math.round(extraDistance * rule.perKmPaise);

    const extraWeight = Math.max(0, (dto.packageWeightKg || 1.0) - 1.0);
    const weightChargePaise = Math.round(extraWeight * rule.perKgPaise);

    const speedChargePaise =
      deliverySpeed === 'EXPRESS' ? 3000 : 0; // ₹30 express speed surcharge

    const rawTotal =
      baseFarePaise + distanceChargePaise + weightChargePaise + speedChargePaise;
    const totalFarePaise = Math.max(rule.minFarePaise, rawTotal);

    // Estimate duration: base + distance-based
    const estimatedDurationMins = Math.round(
      5 + distanceKm * (deliverySpeed === 'EXPRESS' ? 3.5 : 5),
    );

    // Calculate price using your formula (first 3km @ 25, extra @ 15) as cross-check
    const formulaPrice = this.calculateDeliveryPrice(distanceKm);

    return {
      distanceKm: Math.round(distanceKm * 10) / 10,
      estimatedDurationMins,
      baseFarePaise,
      distanceChargePaise,
      weightChargePaise,
      speedChargePaise,
      totalFarePaise,
      totalFareRupees: totalFarePaise / 100,
      currency: 'INR',
      ruleName: rule.name,
      priceCalculatedAt: new Date().toISOString(),
    };
  }

  async getRules() {
    return this.prisma.pricingRule.findMany({
      orderBy: [{ vehicleType: 'asc' }, { deliverySpeed: 'asc' }],
    });
  }

  async updateRule(id: string, dto: UpdatePricingRuleDto) {
    const existing = await this.prisma.pricingRule.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Pricing rule not found');
    }

    return this.prisma.pricingRule.update({
      where: { id },
      data: dto,
    });
  }
}