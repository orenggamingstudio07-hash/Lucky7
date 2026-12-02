package com.sevenupdown.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sevenupdown.entity.User;
import com.sevenupdown.exception.BadRequestException;
import com.sevenupdown.exception.UnauthorizedException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class OperationsWalletService {

    private static final Logger log = LoggerFactory.getLogger(OperationsWalletService.class);
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final boolean enabled;
    private final String internalServiceKey;
    private final RestClient restClient;

    public OperationsWalletService(
        @Value("${app.ops.enabled:false}") boolean enabled,
        @Value("${app.ops.api-url:https://operations.dpbossking.com}") String apiUrl,
        @Value("${app.ops.internal-service-key:}") String internalServiceKey
    ) {
        this.enabled = enabled;
        this.internalServiceKey = internalServiceKey != null ? internalServiceKey.trim() : "";
        String normalizedBase = apiUrl != null ? apiUrl.trim().replaceAll("/+$", "") : "https://operations.dpbossking.com";
        this.restClient = RestClient.builder()
            .baseUrl(normalizedBase)
            .build();
    }

    public boolean isEnabled() {
        return enabled && !internalServiceKey.isBlank();
    }

    public boolean isOpsSession(User user) {
        return isEnabled()
            && user != null
            && user.getOpsToken() != null && !user.getOpsToken().isBlank()
            && user.getOpsPartnerCode() != null && !user.getOpsPartnerCode().isBlank();
    }

    /**
     * Fetches authoritative initial player balance (opType 2051).
     */
    public long fetchInitialBalance(String token, String partnerCode) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("token", token);
        body.put("partner_code", partnerCode);

        JsonNode response = postInternal("/api/v1/wallet/balance", body, "OPS_BALANCE_FAILED", "Failed to fetch wallet balance.");
        return extractBalance(response, "OPS_BALANCE_FAILED");
    }

    /**
     * Settles a round bet/win (opType 2052, ttype 1) and returns authoritative balance.
     */
    public long creditTransfer(
        User player,
        String roundId,
        String tranId,
        long bet,
        long win,
        String gameType,
        int ttype
    ) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("token", player.getOpsToken());
        body.put("partner_code", player.getOpsPartnerCode());
        body.put("gid", parseGid(player.getOpsGid()));
        body.put("bet", bet);
        body.put("win", win);
        body.put("game_type", gameType);
        body.put("tranid", tranId);
        body.put("ttype", ttype);
        body.put("roundid", roundId);

        JsonNode response = postInternal("/api/v1/wallet/credit-transfer", body, "OPS_TRANSFER_FAILED", "Wallet settlement failed.");
        return extractBalance(response, "OPS_TRANSFER_FAILED");
    }

    /**
     * Refunds an aborted round after debit (opType 2052, game_type="refund", ttype=2).
     */
    public long refundRound(User player, String roundId, long bet) {
        String refundTranId = (player.getOpsGid() != null && !player.getOpsGid().isBlank() ? player.getOpsGid().trim() : "0")
            + "-" + roundId + "-refund";
        return creditTransfer(player, roundId, refundTranId, bet, 0L, "refund", 2);
    }

    private JsonNode postInternal(String path, Map<String, Object> body, String errorCode, String fallbackMessage) {
        int maxAttempts = 3;
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                JsonNode response = restClient.post()
                    .uri(path)
                    .header("X-Internal-Key", internalServiceKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);

                if (response == null) {
                    throw new BadRequestException(errorCode, fallbackMessage);
                }

                if (!response.path("status").asBoolean(false)) {
                    String errCode = response.path("code").asText("");
                    String msg = response.hasNonNull("message")
                        ? response.get("message").asText(fallbackMessage)
                        : fallbackMessage;

                    if (isSessionInvalidError(errCode, msg)) {
                        throw new UnauthorizedException("OPS_SESSION_EXPIRED", "Session expired. Please return to lobby.");
                    }
                    if (isRetryableError(errCode, msg) && attempt < maxAttempts) {
                        sleepBackoff(attempt);
                        continue;
                    }
                    throw new BadRequestException(errorCode, msg);
                }
                return response;
            } catch (UnauthorizedException ex) {
                throw ex;
            } catch (HttpClientErrorException ex) {
                JsonNode errNode = parseErrorBody(ex.getResponseBodyAsString());
                String errCode = errNode != null ? errNode.path("code").asText("") : "";
                String msg = errNode != null && errNode.hasNonNull("message")
                    ? errNode.get("message").asText(fallbackMessage)
                    : fallbackMessage;
                if (isSessionInvalidError(errCode, msg)) {
                    throw new UnauthorizedException("OPS_SESSION_EXPIRED", "Session expired. Please return to lobby.");
                }
                throw new BadRequestException(errorCode, msg);
            } catch (HttpServerErrorException | ResourceAccessException ex) {
                log.warn("Transient operations error on {} (attempt {}/{}): {}", path, attempt, maxAttempts, ex.getMessage());
                if (attempt < maxAttempts) {
                    sleepBackoff(attempt);
                    continue;
                }
                throw new BadRequestException(errorCode, "Network timeout communicating with wallet service. Please retry.");
            } catch (BadRequestException ex) {
                throw ex;
            } catch (Exception ex) {
                log.warn("Operations call {} failed: {}", path, ex.getMessage());
                throw new BadRequestException(errorCode, fallbackMessage);
            }
        }
        throw new BadRequestException(errorCode, fallbackMessage);
    }

    private boolean isSessionInvalidError(String code, String message) {
        String combined = (code + " " + message).toUpperCase();
        return combined.contains("ERR-0011") || combined.contains("ERR-0012") || combined.contains("ERR-0013");
    }

    private boolean isRetryableError(String code, String message) {
        String combined = (code + " " + message).toUpperCase();
        return combined.contains("ERR-0020") || combined.contains("ERR-0021");
    }

    private JsonNode parseErrorBody(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return MAPPER.readTree(raw);
        } catch (Exception ignored) {
            return null;
        }
    }

    private void sleepBackoff(int attempt) {
        try {
            Thread.sleep(attempt == 1 ? 300L : 700L);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }

    private long extractBalance(JsonNode response, String errorCode) {
        JsonNode balanceNode = response.get("balance");
        if (balanceNode != null && balanceNode.isNumber()) {
            return Math.round(balanceNode.asDouble());
        }
        JsonNode messageNode = response.get("message");
        if (messageNode != null && messageNode.isNumber()) {
            return Math.round(messageNode.asDouble());
        }
        if (messageNode != null && messageNode.isTextual()) {
            try {
                return Math.round(Double.parseDouble(messageNode.asText().trim()));
            } catch (NumberFormatException ignored) {
                // Fall through
            }
        }
        JsonNode dataBalance = response.path("data").get("balance");
        if (dataBalance != null && dataBalance.isNumber()) {
            return Math.round(dataBalance.asDouble());
        }
        throw new BadRequestException(errorCode, "Authoritative balance missing in operations response.");
    }

    private Object parseGid(String rawGid) {
        if (rawGid == null || rawGid.isBlank()) {
            return 0;
        }
        try {
            return Long.parseLong(rawGid.trim());
        } catch (NumberFormatException ex) {
            return rawGid.trim();
        }
    }
}
